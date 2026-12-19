"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { SaveGameAdapter, createSaveScanCache, resolveSaveGameCapabilities } = require("../save-game-adapter.js");
const { createSaveGameOperations } = require("../save-game-operations.js");
const config = require("../save-game-config.js");
const { WatchDogs2SaveAdapter } = require("../save-games-core.js");

async function makeFixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "wd2-save-regression-"));
  t.after(() => fs.rm(root, { force: true, recursive: true }));
  return root;
}

async function writeSave(directory, name, contents) {
  await fs.mkdir(directory, { recursive: true });
  const file = path.join(directory, name);
  await fs.writeFile(file, contents);
  return file;
}

async function prepareRestore(t, occupiedFirst = true) {
  const root = await makeFixture(t);
  const adapter = new WatchDogs2SaveAdapter();
  const live = path.join(root, "live");
  const backup = path.join(root, "backup");
  const source = path.join(root, "source");
  const liveFirst = path.join(live, "1.save");
  if (occupiedFirst) await writeSave(live, "1.save", "old companion");
  const liveSecond = await writeSave(live, "2.save", "old playable");
  await writeSave(source, "1.save", "new companion");
  await writeSave(source, "2.save", "new playable");
  const plans = await adapter.planLiveRestore(await adapter.listSaves(source), live);
  return { adapter, backup, live, liveFirst, liveSecond, plans };
}

test("a failed second replacement rolls back the first slot and keeps its recovery snapshot", async (t) => {
  const { adapter, backup, live, liveFirst, liveSecond, plans } = await prepareRestore(t);
  const link = fs.link;
  t.mock.method(fs, "link", async (source, target) => {
    if (target === liveSecond && source.endsWith(".tmp")) throw new Error("Injected second-slot failure");
    await link(source, target);
  });

  await assert.rejects(adapter.restoreLiveSaves(plans, live, backup), /Injected second-slot failure/);
  assert.equal(await fs.readFile(liveFirst, "utf8"), "old companion");
  assert.equal(await fs.readFile(liveSecond, "utf8"), "old playable");
  const copies = await adapter.listProfileSaves(backup);
  assert.deepEqual(copies.map(save => save.name), ["1.save", "2.save"]);
  assert.equal(await fs.readFile(copies[0].path, "utf8"), "old companion");
});

test("rollback removes a slot created by the failed restore", async (t) => {
  const { adapter, backup, live, liveFirst, liveSecond, plans } = await prepareRestore(t, false);
  const link = fs.link;
  t.mock.method(fs, "link", async (source, target) => {
    if (target === liveSecond && source.endsWith(".tmp")) throw new Error("Injected second-slot failure");
    await link(source, target);
  });

  await assert.rejects(adapter.restoreLiveSaves(plans, live, backup), /Injected second-slot failure/);
  await assert.rejects(fs.access(liveFirst), { code: "ENOENT" });
  assert.equal(await fs.readFile(liveSecond, "utf8"), "old playable");
});

test("rollback preserves intervening changes and reports where recovery copies are stored", async (t) => {
  const { adapter, backup, live, liveFirst, liveSecond, plans } = await prepareRestore(t);
  const link = fs.link;
  t.mock.method(fs, "link", async (source, target) => {
    if (target === liveSecond && source.endsWith(".tmp")) {
      await fs.writeFile(liveFirst, "external write");
      throw new Error("Injected second-slot failure");
    }
    await link(source, target);
  });

  await assert.rejects(adapter.restoreLiveSaves(plans, live, backup), /Rollback could not restore.*recovery backups/);
  assert.equal(await fs.readFile(liveFirst, "utf8"), "external write");
  assert.equal(await fs.readFile(liveSecond, "utf8"), "old playable");
  const copies = await adapter.listProfileSaves(backup);
  assert.equal(await fs.readFile(copies.find(save => save.name === "1.save").path, "utf8"), "old companion");
});

test("a failed restore rolls back changes across live version folders", async (t) => {
  const { adapter, backup, live, liveFirst, plans } = await prepareRestore(t);
  const nextVersion = path.join(path.dirname(live), "next-version");
  const nextSlot = await writeSave(nextVersion, "2.save", "another original");
  const nextPlans = await adapter.planLiveRestore([plans[1].save], nextVersion);
  const link = fs.link;
  t.mock.method(fs, "link", async (source, target) => {
    if (target === nextSlot && source.endsWith(".tmp")) throw new Error("Injected next-version failure");
    await link(source, target);
  });

  await assert.rejects(adapter.restoreLiveSaveBatch([
    { plans, destination: live, backupDirectory: backup },
    { plans: nextPlans, destination: nextVersion, backupDirectory: path.join(backup, "next-version") },
  ]), /Injected next-version failure/);
  assert.equal(await fs.readFile(liveFirst, "utf8"), "old companion");
  assert.equal(await fs.readFile(path.join(live, "2.save"), "utf8"), "old playable");
  assert.equal(await fs.readFile(nextSlot, "utf8"), "another original");
});

test("repeat backups keep original slot names in separate snapshots", async (t) => {
  const root = await makeFixture(t);
  const adapter = new WatchDogs2SaveAdapter();
  const source = path.join(root, "account", "2688");
  const destination = path.join(root, "profile", "2688");
  await writeSave(destination, "5.save", "legacy backup");
  for (const contents of ["initial", "changed"]) {
    await writeSave(source, "1.save", contents);
    await writeSave(source, "2.save", contents);
    await adapter.copyUniqueSaves(await adapter.listSaves(source), destination);
  }
  const copies = await adapter.listProfileSaves(destination);
  const legacy = copies.find(save => save.name === "5.save");
  assert.deepEqual(adapter.getLegacyRestoreTargets(legacy), ["2.save", "3.save", "4.save", "1.save"]);
  const snapshots = copies.filter(save => save.snapshotId !== undefined);
  assert.deepEqual(snapshots.map(save => save.name).sort(), ["1.save", "1.save", "2.save", "2.save"]);
  const ids = new Set(snapshots.map(save => save.snapshotId));
  assert.equal(ids.size, 2);
  for (const id of ids) {
    const slots = snapshots.filter(save => save.snapshotId === id);
    const manifest = JSON.parse(await fs.readFile(path.join(destination, id, "vortex-save-manifest.json"), "utf8"));
    assert.deepEqual(manifest, {
      schemaVersion: 1,
      saves: ["1.save", "2.save"].map((slotName) => ({
        path: "set-1/" + slotName,
        slotName,
        versionId: "2688",
        snapshotId: id,
      })),
    });
    assert.deepEqual(slots.map(({ slotName, versionId }) => [slotName, versionId]), [["1.save", "2688"], ["2.save", "2688"]]);
    const plan = await adapter.planLiveRestore(slots, source);
    assert.deepEqual(plan.map(entry => entry.targetName), ["1.save", "2.save"]);
  }
  assert.equal((await adapter.copyUniqueSaves(await adapter.listSaves(source), destination)).duplicates, 2);
});

test("removal deletes complete companion-file and folder saves and preserves unrelated files", async (t) => {
  const root = await makeFixture(t);
  const adapter = new SaveGameAdapter();
  const main = await writeSave(root, "slot.sav", "save");
  const picture = await writeSave(root, "slot.png", "picture");
  const slot = path.join(root, "slot-folder");
  const state = await writeSave(slot, "state.bin", "state");
  const metadata = await writeSave(slot, "metadata.bin", "metadata");
  const unrelated = await writeSave(slot, "notes.txt", "keep");

  await adapter.removeSaveUnit({ name: "slot.sav", path: main, root, members: ["slot.sav", "slot.png"] });
  await adapter.removeSaveUnit({
    name: "slot-folder",
    path: slot,
    root,
    members: ["slot-folder/state.bin", "slot-folder/metadata.bin"],
  });
  for (const file of [main, picture, state, metadata]) await assert.rejects(fs.access(file), { code: "ENOENT" });
  assert.equal(await fs.readFile(unrelated, "utf8"), "keep");
});

test("scan cache keeps the progress reader receiver and invalidates when inputs change", async () => {
  class ProgressAdapter extends SaveGameAdapter {
    #reads = 0;

    readProgress() { return ++this.#reads; }
  }
  const { readProgress } = resolveSaveGameCapabilities(new ProgressAdapter());
  const cache = createSaveScanCache(readProgress);
  const save = { size: 12, modified: new Date(5000) };
  assert.equal(await cache.readProgress("test.save", save), 1);
  assert.equal(await cache.readProgress("test.save", { ...save }), 1);
  assert.equal(await cache.readProgress("test.save", { ...save, modified: new Date(6000) }), 2);

  assert.deepEqual(await Promise.all([
    cache.readProgress("test.save", { ...save, size: 13 }),
    cache.readProgress("test.save", { ...save, size: 13 }),
  ]), [3, 3]);
  assert.equal(await cache.readProgress("another.save", { ...save, size: 13 }), 4);

  let scans = 0;
  const scan = async () => ++scans;
  const mod = {};
  assert.equal(await cache.scanMod("test", mod, "staging", scan), 1);
  assert.equal(await cache.scanMod("test", mod, "staging", scan), 1);
  assert.equal(await cache.scanMod("test", {}, "staging", scan), 2);
  assert.equal(await cache.scanMod("test", mod, "moved-staging", scan), 3);
  cache.forgetRemovedMods({});
  assert.equal(await cache.scanMod("test", mod, "moved-staging", scan), 4);
  assert.deepEqual(await Promise.all([
    cache.scanMod("test", mod, "another-staging", scan),
    cache.scanMod("test", mod, "another-staging", scan),
  ]), [5, 5]);
});

test("explicitly added version folders stay visible under an ignored parent account", async (t) => {
  const root = await makeFixture(t);
  const adapter = new WatchDogs2SaveAdapter();
  const accountRoot = path.join(root, "ubisoft");
  const account = path.join(accountRoot, "player");
  const version = path.join(account, "2688");
  await writeSave(version, "2.save", "saved");
  assert.deepEqual((await adapter.listManagedAccounts(root, accountRoot)).map(item => item.path), [account]);

  await adapter.forgetManagedAccount(root, accountRoot, account);
  await adapter.addManagedAccount(root, accountRoot, version);
  const locations = await new WatchDogs2SaveAdapter().listManagedAccounts(root, accountRoot);
  assert.deepEqual(locations.map(item => [item.path, item.direct]), [[version, true]]);
});

test("archive import cleans up staging after cancellation, extraction failure, and success", async (t) => {
  const root = await makeFixture(t);
  const adapter = new WatchDogs2SaveAdapter();
  const operations = createSaveGameOperations({ ...config, adapter }, root);
  const archive = path.join(root, "saves.zip");
  let stage;
  const extractArchive = async (input, destination) => {
    assert.equal(input, archive);
    stage = destination;
    await writeSave(path.join(stage, "2688"), "2.save", "Ubisoft slot");
    await writeSave(stage, "3.save", "Unidentified slot");
  };
  const importArchive = (chooseVersion) => operations.importFromPath(archive, "profile", { extractArchive, chooseVersion });

  assert.equal(await importArchive(() => undefined), undefined);
  await assert.rejects(fs.stat(stage), { code: "ENOENT" });
  assert.deepEqual(await operations.readProfileSaves([{ id: "profile", name: "Profile" }]), []);

  await assert.rejects(operations.importFromPath(archive, "profile", {
    extractArchive: async (input, destination) => {
      await extractArchive(input, destination);
      throw new Error("Injected extraction failure");
    },
    chooseVersion: () => assert.fail("Cannot prompt after an extraction failure"),
  }), /Injected extraction failure/);
  await assert.rejects(fs.stat(stage), { code: "ENOENT" });

  assert.deepEqual(await importArchive((versions) => versions.find((version) => version.id === "3619").id), {
    copied: 2,
    duplicates: 0,
  });
  await assert.rejects(fs.stat(stage), { code: "ENOENT" });
  const saves = await operations.readProfileSaves([{ id: "profile", name: "Profile" }]);
  assert.deepEqual(saves.map(({ versionId, name }) => [versionId, name]), [["2688", "2.save"], ["3619", "3.save"]]);
});

test("restore preparation passes Watch Dogs 2 slot choices to the caller and backs up the replaced slot", async (t) => {
  const root = await makeFixture(t);
  const adapter = new WatchDogs2SaveAdapter();
  const operations = createSaveGameOperations({ ...config, adapter, versions: [{ id: "2688", folder: "" }] }, root);
  const account = { path: path.join(root, "account"), label: "Account" };
  const liveFile = await writeSave(account.path, "2.save", "previous playable");
  const source = path.join(root, "source");
  await writeSave(source, "5.save", "legacy playable");
  const rows = await adapter.listSaves(source);

  assert.equal(await operations.prepareRestore(rows, account, "profile", () => undefined), undefined);
  const plan = await operations.prepareRestore(rows, account, "profile", (save, prompt) => {
    assert.equal(save.name, "5.save");
    assert.deepEqual(prompt.choices, ["2.save", "3.save", "4.save", "1.save"]);
    assert.match(prompt.message, /1\.save for companion data/);
    return "2.save";
  });
  assert.equal(await fs.readFile(liveFile, "utf8"), "previous playable");
  assert.deepEqual(await operations.restore(plan), { imported: 1, duplicates: 0 });
  assert.equal(await fs.readFile(liveFile, "utf8"), "legacy playable");
  assert.deepEqual(await fs.readdir(account.path), ["2.save"]);
  const [backup] = await operations.readProfileSaves([{ id: "profile", name: "Profile" }]);
  assert.equal(backup.name, "2.save");
  assert.equal(await fs.readFile(backup.path, "utf8"), "previous playable");
});

async function scanSources(operations, profiles, mods) {
  const [live, profileSaves, saveMods] = await Promise.all([
    operations.scanLive(),
    operations.readProfileSaves(profiles),
    operations.scanInstalledSaveMods(mods),
  ]);
  return { ...live, profileSaves, saveMods };
}

test("discovery combines live, profile, and installed mod saves without Vortex", async (t) => {
  const root = await makeFixture(t);
  const adapter = new WatchDogs2SaveAdapter();
  const liveRoot = path.join(root, "ubisoft");
  t.mock.method(adapter, "getSaveRoot", () => liveRoot);
  const account = path.join(liveRoot, "player");
  await writeSave(path.join(account, "2688"), "2.save", "live");
  await writeSave(adapter.getProfileSavePath(root, "profile", "2688"), "3.save", "backup");
  const modRoot = path.join(root, "mod");
  const modPath = await writeSave(path.join(modRoot, "3619"), "4.save", "mod");
  await writeSave(modRoot, "vortex-save-manifest.json", JSON.stringify({
    schemaVersion: 1,
    saves: [{ path: "3619/4.save", versionId: "2688", slotName: "4.save" }],
  }));
  const operations = createSaveGameOperations({ ...config, adapter }, root);

  const result = await scanSources(operations, [{ id: "profile", name: "Profile" }], {
    mod: { mod: { attributes: { modName: "Save mod" } }, installPath: modRoot },
  });
  assert.deepEqual(result.accounts.map(({ path }) => path), [account]);
  assert.deepEqual(result.liveSaves.map(({ accountPath, name }) => [accountPath, name]), [[account, "2.save"]]);
  assert.deepEqual(result.profileSaves.map(({ profileId, name }) => [profileId, name]), [["profile", "3.save"]]);
  assert.equal(result.saveMods[0].name, "Save mod");
  assert.deepEqual(result.saveMods[0].files.map(({ path, versionId, slotName }) => [path, versionId, slotName]), [[modPath, "2688", "4.save"]]);
});

test("an adapter without optional hooks can export companion files through the default copier", async (t) => {
  const root = await makeFixture(t);
  const adapter = {};
  const { liveRestore, readProgress } = resolveSaveGameCapabilities(adapter);
  assert.equal(liveRestore, undefined);
  assert.equal(readProgress, undefined);
  assert.equal(await createSaveScanCache(readProgress).readProgress("test.save", {}), undefined);
  const source = path.join(root, "source");
  const savePath = await writeSave(source, "slot.sav", "save");
  await writeSave(source, "slot.png", "thumbnail");
  const operations = createSaveGameOperations({ ...config, adapter }, root);
  const destination = await operations.exportSaves([{
    kind: "profile",
    versionId: "2688",
    name: "slot.sav",
    path: savePath,
    root: source,
    members: ["slot.sav", "slot.png"],
  }], root);
  const exportFolder = path.join(destination, "2688", "profile-1");
  assert.equal(await fs.readFile(path.join(exportFolder, "slot.sav"), "utf8"), "save");
  assert.equal(await fs.readFile(path.join(exportFolder, "slot.png"), "utf8"), "thumbnail");
});

test("incomplete live restore hooks fail capability resolution", () => {
  class IncompleteRestoreAdapter extends SaveGameAdapter {
    planLiveRestore() {}
  }
  assert.throws(() => resolveSaveGameCapabilities(new IncompleteRestoreAdapter()), /requires both/);
});

test("restricted restore without a batch hook or slot prompt keeps the adapter receiver", async (t) => {
  const root = await makeFixture(t);
  class RestrictedAdapter extends SaveGameAdapter {
    #planned = [];
    planLiveRestore(saves, directory) {
      this.#planned = saves;
      assert.equal(directory, path.join(root, "2688"));
      return saves;
    }
    restoreLiveSaves(plans, directory, backupDirectory) {
      assert.equal(plans, this.#planned);
      assert.equal(directory, path.join(root, "2688"));
      assert.equal(backupDirectory, path.join(root, "profile", "2688"));
      return { planned: plans, duplicates: 0 };
    }
    getProfileSavePath(data, profile, version) {
      return path.join(data, profile, version);
    }
  }
  const adapter = new RestrictedAdapter();
  const operations = createSaveGameOperations({ ...config, adapter }, root);
  const plan = await operations.prepareRestore(
    [{ name: "2.save", versionId: "2688" }],
    { path: root },
    "profile",
    () => assert.fail("This adapter supplies no slot prompt"),
  );
  assert.equal(operations.requiresRestoreBackup, true);
  assert.deepEqual(await operations.restore(plan), { imported: 1, duplicates: 0 });
});

test("exported manifests round-trip version and slot identity through a wrapped archive", async (t) => {
  const root = await makeFixture(t);
  const adapter = new WatchDogs2SaveAdapter();
  const operations = createSaveGameOperations({ ...config, adapter }, root);
  const rows = await Promise.all(["2688", "3619"].map(async (versionId) => ({
    name: "5.save",
    slotName: "2.save",
    path: await writeSave(path.join(root, versionId), "5.save", versionId),
    kind: "profile",
    versionId,
  })));
  const exported = await operations.exportSaves(rows, root);
  const manifest = JSON.parse(await fs.readFile(path.join(exported, "vortex-save-manifest.json"), "utf8"));
  assert.deepEqual(manifest.saves, rows.map(({ versionId, slotName }, index) => ({
    path: versionId + "/profile-" + (index + 1) + "/5.save",
    versionId,
    slotName,
  })));

  const result = await operations.importFromPath("export.zip", "profile", {
    extractArchive: (_, destination) => fs.cp(exported, path.join(destination, "3619", "wrapped"), { recursive: true }),
    chooseVersion: () => assert.fail("Manifest identifies both versions"),
  });
  assert.deepEqual(result, { copied: 2, duplicates: 0 });
  const saves = await operations.readProfileSaves([{ id: "profile", name: "Profile" }]);
  assert.deepEqual(saves.map(({ versionId, name, slotName }) => [versionId, name, slotName]), [
    ["2688", "5.save", "2.save"],
    ["3619", "5.save", "2.save"],
  ]);
  assert.deepEqual(await Promise.all(saves.map(save => fs.readFile(save.path, "utf8"))), ["2688", "3619"]);
  const plan = await operations.prepareRestore(
    [saves[0]], { path: path.join(root, "live") }, "profile",
    () => assert.fail("Manifest identifies the playable slot"),
  );
  assert.equal(plan.destinations[0].plan[0].targetName, "2.save");
});

test("older snapshots and archives still load without a usable manifest", async (t) => {
  const root = await makeFixture(t);
  const adapter = new WatchDogs2SaveAdapter();
  const operations = createSaveGameOperations({ ...config, adapter }, root);
  const profileFolder = adapter.getProfileSavePath(root, "profile", "2688");
  await writeSave(path.join(profileFolder, "snapshot-old", "set-1"), "5.save", "legacy");
  const [backup] = await operations.readProfileSaves([{ id: "profile", name: "Profile" }]);
  assert.equal(backup.name, "5.save");
  assert.equal(backup.snapshotId, "snapshot-old");
  assert.deepEqual(adapter.getLegacyRestoreTargets(backup), ["2.save", "3.save", "4.save", "1.save"]);

  for (const manifest of [
    "{",
    JSON.stringify({ schemaVersion: 2, saves: [{ path: "3619/2.save", versionId: "2688" }] }),
    JSON.stringify({ schemaVersion: 1, saves: [{ path: "../3619/2.save", slotName: "1.save", versionId: "2688" }] }),
  ]) {
    const result = await operations.importFromPath("older.zip", "profile", {
      extractArchive: async (_, destination) => {
        await writeSave(path.join(destination, "3619"), "2.save", manifest);
        await writeSave(destination, "vortex-save-manifest.json", manifest);
      },
      chooseVersion: () => assert.fail("The legacy version folder identifies the save"),
    });
    assert.deepEqual(result, { copied: 1, duplicates: 0 });
  }
  assert.equal((await operations.readProfileSaves([{ id: "profile", name: "Profile" }]))
    .filter(save => save.versionId === "3619" && save.slotName === "2.save").length, 3);
});

test("refresh checks mod metadata and rescans only the installation with changed files", async (t) => {
  const root = await makeFixture(t);
  const adapter = new WatchDogs2SaveAdapter();
  const liveRoot = path.join(root, "ubisoft");
  t.mock.method(adapter, "getSaveRoot", () => liveRoot);
  const scan = t.mock.method(adapter, "collectSaveFiles");
  const progress = t.mock.method(adapter, "readProgress", async file => fs.readFile(file, "utf8"));
  const nested = path.join(root, "one", "nested", "2688");
  const live = await writeSave(path.join(liveRoot, "player", "2688"), "2.save", "live");
  await writeSave(nested, "2.save", "before");
  await writeSave(path.join(root, "two"), "4.save", "second");
  const manifest = await writeSave(path.join(root, "one"), "vortex-save-manifest.json", JSON.stringify({
    schemaVersion: 1, saves: [{ path: "nested/2688/2.save", versionId: "2688" }],
  }));
  const mods = {
    one: { mod: {}, installPath: path.join(root, "one") },
    two: { mod: {}, installPath: path.join(root, "two") },
  };
  const ops = createSaveGameOperations({ ...config, adapter }, root);

  await scanSources(ops, [], mods);
  assert.equal(scan.mock.callCount(), 2);
  assert.equal(progress.mock.callCount(), 3);
  const unchanged = await scanSources(ops, [], mods);
  assert.equal(unchanged.saveMods[0].files[0].progress, "before");
  assert.equal(scan.mock.callCount(), 2);
  assert.equal(progress.mock.callCount(), 3);

  await fs.writeFile(live, "new live");
  assert.equal((await scanSources(ops, [], mods)).liveSaves[0].progress, "new live");
  assert.equal(scan.mock.callCount(), 2);
  assert.equal(progress.mock.callCount(), 4);

  await writeSave(nested, "2.save", "updated");
  await writeSave(nested, "3.save", "added");
  const changed = await scanSources(ops, [], mods);
  assert.deepEqual(changed.saveMods[0].files.map(save => save.progress), ["updated", "added"]);
  assert.equal(scan.mock.callCount(), 3);
  assert.equal(scan.mock.calls[2].arguments[0], mods.one.installPath);
  assert.equal(progress.mock.callCount(), 6);

  await fs.writeFile(manifest, JSON.stringify({
    schemaVersion: 1, saves: [{ path: "nested/2688/2.save", versionId: "3619", slotName: "2.save" }],
  }));
  const changedManifest = await scanSources(ops, [], mods);
  assert.equal(changedManifest.saveMods[0].files[0].versionId, "3619");
  assert.equal(scan.mock.callCount(), 4);
  assert.equal(progress.mock.callCount(), 6);

  await fs.unlink(path.join(nested, "3.save"));
  const removed = await scanSources(ops, [], mods);
  assert.deepEqual(removed.saveMods[0].files.map(save => save.name), ["2.save"]);
  assert.equal(scan.mock.callCount(), 5);
  assert.equal(progress.mock.callCount(), 6);
});

test("restore preserves a write between validation and displacement", async (t) => {
  const { adapter, backup, live, liveFirst, liveSecond, plans } = await prepareRestore(t);
  const rename = fs.rename;
  t.mock.method(fs, "rename", async (source, target) => {
    if (source === liveSecond && target.endsWith(".displaced")) {
      await fs.writeFile(source, "external save just before displacement");
    }
    await rename(source, target);
  });
  await assert.rejects(adapter.restoreLiveSaves(plans, live, backup), /2\.save changed/);
  assert.equal(await fs.readFile(liveSecond, "utf8"), "external save just before displacement");
  assert.equal(await fs.readFile(liveFirst, "utf8"), "old companion");
});

test("restore preserves a newly created file in a slot it has displaced", async (t) => {
  const { adapter, backup, live, liveSecond, plans } = await prepareRestore(t);
  const link = fs.link;
  t.mock.method(fs, "link", async (source, target) => {
    if (target === liveSecond && source.endsWith(".tmp")) await fs.writeFile(target, "new external path");
    await link(source, target);
  });
  await assert.rejects(adapter.restoreLiveSaves(plans, live, backup), /displaced file is at/);
  assert.equal(await fs.readFile(liveSecond, "utf8"), "new external path");
  const folder = (await fs.readdir(live)).find(name => name.startsWith(".vortex-restore-"));
  assert.equal(await fs.readFile(path.join(live, folder, "2.save.displaced"), "utf8"), "old playable");
});

test("cleanup warnings preserve a successful restore and cleanup continues across destinations", async (t) => {
  const { adapter, backup, live, liveSecond, plans } = await prepareRestore(t);
  const nextVersion = path.join(path.dirname(live), "next-version");
  const nextSlot = await writeSave(nextVersion, "2.save", "another original");
  const nextPlans = await adapter.planLiveRestore([plans[1].save], nextVersion);
  const remove = fs.rm;
  const attempted = [];
  t.mock.method(fs, "rm", async (folder, options) => {
    if (path.basename(folder).startsWith(".vortex-restore-")) {
      attempted.push(path.dirname(folder));
      if (path.dirname(folder) === live) throw new Error("Injected cleanup failure");
    }
    await remove(folder, options);
  });
  const result = await adapter.restoreLiveSaveBatch([
    { plans, destination: live, backupDirectory: backup },
    { plans: nextPlans, destination: nextVersion, backupDirectory: path.join(backup, "next-version") },
  ]);
  assert.equal(result.planned.length, 3);
  assert.match(result.cleanupWarnings[0], /Injected cleanup failure/);
  assert.deepEqual(attempted, [live, nextVersion]);
  assert.equal(await fs.readFile(liveSecond, "utf8"), "new playable");
  assert.equal(await fs.readFile(nextSlot, "utf8"), "new playable");
});

test("profile moves retain externally updated sources after copying or deduplicating", async (t) => {
  const root = await makeFixture(t);
  const adapter = new WatchDogs2SaveAdapter();
  const ops = createSaveGameOperations({ ...config, adapter }, root);
  const source = adapter.getProfileSavePath(root, "origin", "2688");
  const file = await writeSave(source, "2.save", "approved source");
  const rows = await adapter.listProfileSaves(source);
  const moveRows = rows.map(row => ({ ...row, versionId: "2688" }));
  const copy = adapter.copyUniqueSaves.bind(adapter);
  t.mock.method(adapter, "copyUniqueSaves", async (items, destination) => {
    const result = await copy(items, destination);
    await fs.writeFile(file, "updated source after copy");
    return result;
  });
  for (const duplicate of [false, true]) {
    const result = await ops.moveProfileSaves(moveRows, "destination");
    assert.deepEqual(result, { copied: duplicate ? 0 : 1, duplicates: duplicate ? 1 : 0, kept: ["2.save"], cleanupWarnings: [] });
    assert.equal(await fs.readFile(file, "utf8"), "updated source after copy");
    const [backup] = await ops.readProfileSaves([{ id: "destination", name: "Destination" }]);
    assert.equal(await fs.readFile(backup.path, "utf8"), "approved source");
    await fs.writeFile(file, "approved source");
  }
  adapter.copyUniqueSaves.mock.restore();
  assert.deepEqual(await ops.moveProfileSaves(moveRows, "destination"), { copied: 0, duplicates: 1, kept: [], cleanupWarnings: [] });
  await assert.rejects(fs.access(file), { code: "ENOENT" });
});

test("a profile move preserves a source modified at the moment it is quarantined", async (t) => {
  const root = await makeFixture(t);
  const adapter = new WatchDogs2SaveAdapter();
  const ops = createSaveGameOperations({ ...config, adapter }, root);
  const source = adapter.getProfileSavePath(root, "origin", "2688");
  const file = await writeSave(source, "2.save", "before");
  const rows = await adapter.listProfileSaves(source);
  const rename = fs.rename;
  t.mock.method(fs, "rename", async (from, to) => {
    if (from === file) await fs.writeFile(file, "written at rename");
    await rename(from, to);
  });
  const result = await ops.moveProfileSaves(rows, "destination");
  assert.deepEqual(result.kept, ["2.save"]);
  assert.equal(await fs.readFile(file, "utf8"), "written at rename");
});

test("direct location versions use the adapter or an explicit persisted choice", async (t) => {
  const root = await makeFixture(t);
  const adapter = new WatchDogs2SaveAdapter();
  t.mock.method(adapter, "getSaveRoot", () => path.join(root, "ubisoft"));
  const ops = createSaveGameOperations({ ...config, adapter }, root);
  const nested = path.join(root, "3619", "2688");
  const ambiguous = path.join(root, "2688", "custom");
  await writeSave(nested, "2.save", "Ubisoft edition");
  await writeSave(ambiguous, "3.save", "Steam edition");
  assert.equal((await ops.addAccount(nested, () => assert.fail("Known version"))).versionId, "2688");
  assert.equal(await ops.addAccount(ambiguous, () => undefined), undefined);
  assert.equal((await ops.scanLive()).accounts.length, 1);
  assert.equal((await ops.addAccount(ambiguous, () => "3619")).versionId, "3619");
  const { accounts, liveSaves } = await ops.scanLive();
  assert.deepEqual(Object.fromEntries(liveSaves.map(save => [save.name, save.versionId])), {
    "2.save": "2688", "3.save": "3619",
  });
  await assert.rejects(ops.prepareRestore([liveSaves.find(save => save.versionId === "3619")],
    accounts.find(account => account.path === nested), "profile", () => undefined), /selected save version/);
});

test("deduplication keeps identical bytes in distinct folder slots", async (t) => {
  class SlotAdapter extends SaveGameAdapter {
    identifySaves(_, entries) {
      return entries.filter(entry => entry.isDirectory() && entry.name.startsWith("slot-")).map(entry => ({
        name: entry.name, members: [entry.name + "/state.bin"],
      }));
    }
  }
  const root = await makeFixture(t);
  const adapter = new SlotAdapter();
  const source = path.join(root, "source");
  const destination = path.join(root, "backup");
  for (const name of ["slot-A", "slot-B"]) await writeSave(path.join(source, name), "state.bin", "identical");
  const saves = await adapter.listSaves(source);
  assert.equal((await adapter.copyUniqueSaves(saves, destination)).planned.length, 2);
  assert.equal((await adapter.copyUniqueSaves(saves, destination)).duplicates, 2);
  assert.deepEqual((await adapter.listSaves(destination)).map(save => save.name), ["slot-A", "slot-B"]);
});

test("snapshot batches skip unchanged slots and deduplication skips unrelated history", async (t) => {
  const root = await makeFixture(t);
  const adapter = new WatchDogs2SaveAdapter();
  const source = path.join(root, "source");
  const destination = path.join(root, "history", "2688");
  await writeSave(source, "1.save", "same");
  await writeSave(source, "2.save", "old");
  await adapter.copyUniqueSaves(await adapter.listSaves(source), destination);
  await writeSave(source, "2.save", "new");
  const list = adapter.listProfileSaves.bind(adapter);
  t.mock.method(adapter, "listProfileSaves", async folder => [
    ...await list(folder),
    { name: "3.save", size: 3, path: path.join(root, "unreadable-unrelated-history") },
    { name: "2.save", size: 99, path: path.join(root, "unreadable-other-size") },
  ]);
  const result = await adapter.copyUniqueSaves(await adapter.listSaves(source), destination);
  assert.deepEqual(result.planned.map(save => save.name), ["2.save"]);
  assert.equal(result.duplicates, 1);
  const saves = await list(destination);
  const original = saves.find(save => save.name === "1.save");
  const newer = saves.find(save => save.snapshotId !== original.snapshotId);
  assert.deepEqual(saves.filter(save => save.snapshotId === newer.snapshotId).map(save => save.name), ["2.save"]);
});

test("profile duplicates do not block importing into a free redirected local slot", async (t) => {
  const root = await makeFixture(t);
  const documents = path.join(root, "redirected");
  const adapter = new WatchDogs2SaveAdapter(() => documents);
  t.mock.method(adapter, "getSaveRoot", () => path.join(root, "launcher"));
  for (const id of ["A", "B"]) await writeSave(path.join(root, "launcher", id, "2688"), "2.save", id);
  const local = path.join(documents, "CPY_SAVES", "CPY", "UPLAY", "2688");
  const first = await writeSave(local, "1.save", "companion");
  const second = await writeSave(local, "2.save", "playable");
  const mod = path.join(root, "mod");
  const source = await writeSave(path.join(mod, "2688"), "4.save", "new");
  const ops = createSaveGameOperations({ ...config, adapter }, root);
  const [{ files }] = await ops.scanInstalledSaveMods({ m: { mod: {}, installPath: mod } });
  const { accounts } = await ops.scanLive();
  assert.equal(accounts.length, 3);
  const target = accounts.find(item => item.path === local);
  assert.equal(target.versionId, "2688");
  const profile = adapter.getProfileSavePath(root, "default", "2688");
  await writeSave(path.join(profile, "snapshot-old", "set-1"), "4.save", "old");
  assert.deepEqual(await ops.importSaves(files, "default", {}), { copied: 1, duplicates: 0 });
  assert.deepEqual(await ops.importSaves(files, "default", {}), { copied: 0, duplicates: 1 });
  const backups = await ops.readProfileSaves([{ id: "default", name: "Default" }]);
  assert.equal(new Set(backups.map(item => item.path)).size, 2);
  assert.equal(new Set(backups.map(item => item.snapshotId)).size, 2);
  await assert.rejects(fs.stat(path.join(local, "4.save")), { code: "ENOENT" });
  const options = {
    chooseVersion: () => "2688",
    toGame: async rows => ops.restore(await ops.prepareRestore(rows, target, "default")),
  };
  assert.deepEqual(await ops.importSaves(files, "default", options), { imported: 1, duplicates: 0 });
  assert.deepEqual(await ops.importFromPath(source, "default", options), { imported: 0, duplicates: 1 });
  assert.equal(await fs.readFile(path.join(local, "4.save"), "utf8"), "new");
  assert.equal(await fs.readFile(first, "utf8"), "companion");
  assert.equal(await fs.readFile(second, "utf8"), "playable");
  assert.equal((await ops.scanLive()).liveSaves.length, 5);
  await ops.forgetAccount(local);
  assert.equal((await ops.scanLive()).accounts.length, 2);
  await ops.addAccount(local);
  assert.equal((await ops.scanLive()).accounts.length, 3);
});

test("unknown mod versions ask once and cancellation leaves both destinations untouched", async (t) => {
  const root = await makeFixture(t);
  const mod = path.join(root, "mod");
  await writeSave(mod, "2.save", "slot");
  const ops = createSaveGameOperations(config, root);
  const [{ files }] = await ops.scanInstalledSaveMods({ m: { mod: {}, installPath: mod } });
  assert.equal(files[0].versionId, undefined);
  let prompts = 0;
  assert.equal(await ops.importSaves(files, "default", {
    chooseVersion: () => { prompts++; },
    toGame: () => assert.fail("cancelled"),
  }), undefined);
  assert.equal(prompts, 1);
  assert.deepEqual(await fs.readdir(root), ["mod"]);
  await ops.importSaves(files, "default", { chooseVersion: () => "3619" });
  assert.deepEqual((await ops.readProfileSaves([{ id: "default" }])).map(item => item.versionId), ["3619"]);
});
