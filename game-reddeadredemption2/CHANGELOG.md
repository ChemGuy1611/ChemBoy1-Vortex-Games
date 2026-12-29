# Changelog

## [1.8.0] - 2026-12-28

- Added: a setting to stop Vortex from changing the game's "commandline.txt" file (Settings > Mods, "Start RDR2 in offline mode while mods are deployed"). Turn it off if the game has trouble starting. It is on by default.

## [1.7.0] - 2026-12-18

- Added: RedM, the multiplayer client, as a second game. It installs the RedM version of visual mods (the "citizen" folder in Visual Redemption, NLR, VESTIGIA and others) into RedM's own folder. Mods without RedM files are refused, with the reason. RedM also gets a "Custom Launch" tool.
- Added: "Install RedM" button on the Red Dead Redemption 2 mods toolbar. After you agree to the RedM Terms of Service, it downloads and runs the RedM installer, and Vortex finds RedM without a rescan. Clicking it again with RedM installed updates RedM.

## [1.6.1] - 2026-12-10

- Fixed: LML replace mods packed without their "replace" folder (an "update" or "update_4" folder holding "x64") installed into the game's own "x64" folder instead of "lml\replace".

## [1.6.0] - 2026-12-09

- Fixed: launching the Rockstar Games Launcher version from Vortex failed with "Steam failed to initialize" or a Rockstar error 133 pop-up.
- Changed: the game now starts in offline mode (no Red Dead Online) through the game's "commandline.txt" file, only while mods are deployed. Purging mods restores Online, even when you start the game outside Vortex. Your own lines in "commandline.txt" are kept.
- Fixed: Steam and Epic copies with a game folder set by hand now launch through their store.
- Fixed: launching the Steam version from Vortex no longer forces offline mode after you purge your mods.

## [1.5.2] - 2026-12-09

- Fixed: LML mods with an "x64" folder inside their own mod folder (Online Content Unlocker) installed as Root Folder mods instead of LML mods.

## [1.5.1] - 2026-12-09

- Improved: the rdr2mods.com browse page now hides the site's banner, sidebar, footer, video and side-skin ads, and ad pop-ups no longer open in your browser.

## [1.5.0] - 2026-12-09

- Removed: the OpenIV tool and the official extension's "DLC Pack (OpenIV)" mod type. Vortex no longer needs the "mods\x64\dlcpacks" folder to be writable.
- Removed: the warning to disable the old "Red Dead Redemption 2 Support" extension, now that this is the official extension. Mods installed with the previous extension still move over automatically.

## [1.4.0] - 2026-12-02

- Added an "ASI Configs" page that lists the .ini config files of your ASI mods, with a button to open each file in your text editor.

## [1.3.5] - 2026-11-24

- Fixed: mods with plain .dll files (not .NET scripts) packed inside an extra folder now install those files straight into the game folder instead of inside that extra folder.

## [1.3.4] - 2026-11-23

- Fixed: the "Lenny's Mod Loader is not installed" warning no longer appears when the loader was copied into the game folder by hand or came with a mod of another type.

## [1.3.3] - 2026-11-23

- Changed: Updated the extension's info.json to the latest Vortex format.

## [1.3.2] - 2026-11-22

- Fixed: optional add-ons that ship beside an LML mod (such as Visual Redemption's "No Vignetting" and "Vanilla Art Style") are now offered when installing, and the ones you tick replace the matching files in that mod's folder.

## [1.3.1] - 2026-11-22

- Added: Vortex creates LML's mods.xml when it doesn't exist yet, so the load order and enabled mods work even if LML Mod Manager has never been opened.

## [1.3.0] - 2026-11-21

- Added a Load Order page for LML mods. Drag mods to set their order and tick or untick them to turn them on or off. Vortex saves this to LML's mods.xml, the same file LML Mod Manager uses, so changes made in either show up in the other.
- Changed: archives that hold only LML mods (plus readmes) now install as LML Mods instead of Root Folder mods, so readme and instruction files no longer land in the game folder. Archives with other files beside their "lml" folder still install to the game folder as before.

## [1.2.0] - 2026-11-21

- Added: translations and other add-ons published on their own Nexus Mods page (such as translations for Shtivi's mods) now install into the folder of the mod they belong to. When more than one installed mod could be the one, you are asked which, or you can install the add-on normally.

## [1.1.1] - 2026-11-21

- Removed unused code. No change to how the extension works.

## [1.1.0] - 2026-11-20

- Added: .NET script mods install to the "scripts" folder. A .dll that is not a .NET script, such as an upscaler, still installs to the game folder.
- Added a notification with a download button when a .NET script is installed and ScriptHookRDR2 .NET is missing.
- Added: save game mods install to your save folder. Only the save slots are installed, never another player's profile settings.
- Added: config mods ("system.xml") install to the game's Settings folder.
- Added: save and config mods are only available when Documents is on the same drive as the game and the staging folder. Otherwise their install stops with an explanation, and a notification at game start explains why.
- Added: installing a save mod before the game has created its profile folder stops with a message to start the game once first.
- Added: mods with several versions or optional parts in one archive (eye colours, editions, compatibility patches) now ask which parts to install.

## [1.0.0] - 2026-11-20

- Added support for Lenny's Mod Loader (LML): the loader installs to the game folder and LML mods install to their own folder inside "lml".
- Added the LML Mod Manager app: it installs with Lenny's Mod Loader into a "ModManager" folder in the game folder, with a tool to launch it from Vortex.
- Added a "Download Lenny's Mod Loader" button that opens its download page inside Vortex, and a reminder when the loader is not installed that explains why it cannot be downloaded automatically.
- Added a "Browse RDR2Mods" page to browse rdr2mods.com inside Vortex and install mods from it.
- Added: loose texture and model mods without an install.xml (horse coats, clothing textures) install to "lml\stream", where LML loads them.
- Added: translations and compatibility files for a mod you already have installed (from the same Nexus Mods page) install into that mod's folder and override its files.
- Added automatic install of ScriptHookRDR2 V2 and its ASI loader from Nexus Mods when they are missing, with update notifications and a "Download ScriptHookRDR2 V2" button. Copies already in the game folder or inside another installed mod (such as the original ScriptHookRDR2 or Ultimate ASI Loader) are left alone. This replaces the official extension's "ScriptHook is missing" warning.
- Added installers for ScriptHookRDR2, its ASI loader and ASI plugins. All of them install to the game folder, each with its own mod type. Ultimate ASI Loader ("version.dll") is recognized as an ASI loader too.
- Added: ASI mods that also include an LML mod folder (such as Ambient Gang and Companion System) install both parts correctly.
- Added an installer for mods that ship an "x64", "lml", "RampageFiles" (Rampage Trainer add-ons) or "reshade-shaders" (ReShade presets) folder, which installs them to the game folder.
- Added: mods that no installer recognizes install to the game folder, with a notification so you can check where they went.
- Added a "Download Visual Redemption" button, with update notifications once it is installed.
- Added game detection for Rockstar Games Launcher installs (Steam and Epic Games Store were already detected).
- Added buttons to open the config, save and downloads folders, the PCGamingWiki, Nexus Mods and SteamDB pages, the changelog, and a bug report page.
- Added OpenIV as a tool. It uses the same tool entry as the official extension, so your OpenIV settings carry over.
- Added support for mods installed with the official Nexus Mods RDR2 extension: they move to this extension's mod types automatically, and ScriptHook and the ASI loader now deploy to the game folder instead of "scripts".
- Added a warning when the official "Red Dead Redemption 2 Support" extension is still enabled, with a button to open the Extensions page.
- Added a notice listing mods the official extension put in "mods\source\content", where the game never loads them, with an option to clean up those leftover files.
- Changed: OpenIV is no longer needed to install mods. The official extension's "mods\source\content" folder and its OpenIV packaging are no longer used.
- Changed: mods the official extension installed as .NET scripts ("scripts" folder) or DLC packs ("mods\x64\dlcpacks") keep deploying there. Newly downloaded .NET script and DLC pack mods are not recognized automatically yet.
- Changed: symlink deployment can now be selected (the official extension did not allow it).
- Changed: the game launches in offline mode (-scOfflineOnly) from Vortex, as it did with the official extension, including when launched through Steam.
- Removed the "You have to deploy before you play the game" reminder.
