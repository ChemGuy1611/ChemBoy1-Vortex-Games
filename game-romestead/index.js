/*//////////////////////////////////////////
Name: Romestead Vortex Extension
Structure: Unity BepinEx/MelonLoader/Custom Loader Hybrid
Author: ChemBoy1
Version: 1.1.9
Date: 2026-12-19
Notes:
- Romestead is a .NET 8 / MonoGame game, not a Unity game: there is no `<Game>`_Data folder, no
  Managed folder and no MelonLoader support. isXna gates every Unity-only path off.
- The loader is a game-specific BepInEx 6 CoreCLR fork published by the developer on the game's own
  Nexus page (romestead/mods/1), not a stock BepInEx release. It hooks through d3d11.dll rather
  than winhttp.dll, and there is no GitHub release or bleeding-edge build to resolve.
//////////////////////////////////////////*/

//Import libraries
const fs = require("fs");
const fsp = fs.promises;
const { actions, fs: vfs, util, selectors, log, VortexError } = require("vortex-api");
const path = require("path");
const crypto = require("crypto");
const template = require("string-template");
const { parseStringPromise } = require("xml2js");
const winapi = require("winapi-bindings");
//Auto-downloader modules. MONO-ONLY EXTENSIONS: delete the bepinexbe_downloader require (and the
//module file itself) - builds.bepinex.dev only publishes IL2CPP builds.
const {
  download,
  findModByFile,
  findDownloadIdByFile,
  resolveVersionByPattern,
  resolveVersionByAssetDate,
  resolveVersionByModVersion,
  resolveVersionByNightlyRun,
  testRequirementVersion,
} = require("./downloader");
const { downloadBepinexBe, checkForBepinexBeUpdate } = require("./bepinexbe_downloader");
const { registerThunderstoreBrowser, onceThunderstoreBrowser } = require("./thunderstore_browser");

// -- START EDIT ZONE -- ///////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////

const USER_HOME = util.getVortexPath("home");
const LOCALLOW = path.join(USER_HOME, "AppData", "LocalLow");
//const DOCUMENTS = util.getVortexPath("documents");
//const ROAMINGAPPDATA = util.getVortexPath("appData");
const LOCALAPPDATA = util.getVortexPath("localAppData");

//Feature toggles
const thunderstoreBrowser = true; //register the "Browse Thunderstore" page

//Specify all the information about the game
const GAME_ID = "romestead";
const STEAMAPP_ID = "1805320"; // https://steamdb.info/app/1805320/
const STEAMAPP_ID_DEMO = null;
const EPICAPP_ID = null;
const GOGAPP_ID = null;
const XBOXAPP_ID = null;
const XBOXEXECNAME = "Game";
const XBOX_PUB_ID = "XXX"; //string after "ID_"
const DISCOVERY_IDS_ACTIVE = [STEAMAPP_ID]; // UPDATE THIS WITH ALL VALID IDs

const TS_COMMUNITY = "romestead"; //https://thunderstore.io/c/romestead/
const TS_BROWSER_CONFIG = {
  tsCommunity: TS_COMMUNITY,
  pageId: `${GAME_ID}-thunderstore-browse`,
  pageTitle: "Browse Thunderstore",
};

const GAME_NAME = "Romestead";
const GAME_NAME_SHORT = "Romestead";
const GAME_STRING = "Romestead"; //string for exe and data folder (seem to always match)
const GAME_STRING_ALT = GAME_STRING; //CHANGE THIS IF IT DOESN'T MATCH
const EXEC = `${GAME_STRING}.exe`;
const EXEC_EGS = EXEC;
const EXEC_GOG = EXEC;
const EXEC_DEMO = EXEC;
const EXEC_XBOX = "gamelaunchhelper.exe";
const EXEC_ALT = `${GAME_STRING_ALT}.exe`;
const PCGAMINGWIKI_URL = "XXX";
const STEAMDB_URL = `https://steamdb.info/app/${STEAMAPP_ID}/`;
const EXTENSION_URL = "https://www.nexusmods.com/site/mods/2311"; //Nexus link to this extension. Used for links

//feature toggles
const isXna = true; //set to true if game is XNA engine
const allowSymlinks = true; //true if game can use symlinks without issues. Typically needs to be false if files have internal references (i.e. pak/ucas/utoc or ba2/esp)
let hasXbox = false; //toggle for Xbox version logic
if (DISCOVERY_IDS_ACTIVE.includes(XBOXAPP_ID)) hasXbox = true;
let multiExe = false; //set to true if there are multiple executables (typically for Xbox/EGS)
if (GAME_STRING_ALT !== GAME_STRING) {
  multiExe = true;
} //*/
const setupNotification = false; //enable to show the user a notification with special instructions (specify below)
const fallbackInstaller = true; //enable fallback installer. Set false if you need to avoid installer collisions
const preventPluginInstall = true; //set to true if you want to prevent plugins not for the current mod loader from installing. Disable if using cross-compatibility plugins.
const loaderSwitchRestart = false; //set to true if you need to restart the extension after switching mod loaders
const enableSaveInstaller = false; //set to true if you want to enable the save installer (only recommended if saves are stored in the game's folder)
const hasCustomMods = false; //set to true if there are modTypes with folder paths dependent on which mod loader is installed
const hasCustomLoader = false; //set to true if there is a custom mod loader
const customLoaderInstaller = false; //set true if the custom loader uses an installer
const hasTextureReplacer = false; //set to true if the game has a Texture Replacer BepInEx plugin that loads .png textures from BepInEx/plugins/TextureReplacer (set TEXTURES_STRING below)
const debug = false; //toggle for debug mode
const exeHasGameVersion = false; //toggle: true if the game devs stamp the real game version (not just the Unity player version) into the exe ProductVersion

const DATA_FOLDER_DEFAULT = `${GAME_STRING}_Data`;
let DATA_FOLDER = DATA_FOLDER_DEFAULT;
const ALT_VERSION = "alt"; //Epic/GOG/demo exe - the Xbox build sets GAME_VERSION to "xbox" itself
const DATA_FOLDER_ALT = `${GAME_STRING_ALT}_Data`; //don't always match
const ROOT_FOLDERS = [DATA_FOLDER, DATA_FOLDER_ALT];
const VERSION_FILE = path.join("Version.info"); // LIKELY to change - usually .txt or .info file, i.e. Version.info. app.info typically does NOT contain version number
let VERSION_FILE_PATH = path.join(DATA_FOLDER, VERSION_FILE);
const hasVersionFile = false; //set to true if there is a Version.info file that contains the game version number
const VER_IDX = 3; //index of the version number in the Version.info file
const VER_SPLIT = " "; //split character for the Version.info file - typically a space

const DEV_REGSTRING = "XXX"; //developer name
const GAME_REGSTRING = "XXX"; //game name
const CONFIG_FOLDERNAME = "XXX";
const SAVE_FOLDERNAME = "XXX";
const hasUserIdFolder = false; //true if there is a folder in the Save path that is a user ID that must be read (i.e. Steam ID)

//Data to determine BepinEx/MelonLoader versions and URLs
const ENGINE_VERSION = "6"; //Unity Engine version - info only atm.
let loaderChoice = false; //true if loader choice is enabled
let recommendedLoader = "bep"; // bep/mel - If loaderChoice false, this determines downloaded loader. Otherwise shows as "(Recommended)" in selector.
let BEPINEX_BUILD = "il2cpp"; // 'mono' or 'il2cpp' - check for "il2cpp_data" folder
const ARCH = "x64"; //'x64' or 'x86' game architecture (64-bit or 32-bit)
const BEP_VER = "5.4.23.5"; //set BepInEx version for mono URLs
const BEP_BE_VER = "788"; //set BepInEx build for BE IL2CPP URLs
const BEP_BE_COMMIT = "5b766a3"; //git commit number for BE IL2CPP builds
const BEPCFGMAN_VER = "19.0"; //set BepInExConfigManager version for direct URLs
let allowBepCfgMan = true; //should BepInExConfigManager be downloaded (via notification)?
let allowMelPrefMan = false; //should MelonPreferencesManager be downloaded (via notification)? disabled 2026-09-14 - plugin causes in-game errors when loaded
let allowModSettingsMenu = true; //should Mod Settings Menu be auto-downloaded on setup?
const allowBepinexNexus = true; //allow Nexus Mods download of BepInEx/MelonLoader
let allowMelonNexus = true;
const BEPINEX_PAGE_NO = 1; //"BepinEx 6 For Romestead" - the developer's own CoreCLR fork
const BEPINEX_FILE_NO = 239; //fallback: 0.3.0 "Romestead BepInEx Mod Loader (Windows)"
const BEPINEX_DOMAIN = GAME_ID;
//The page publishes five main/optional files per version - Windows client, Linux client, a Windows
//one-click installer, and two dedicated-server packages. Newest-main-file alone picks the installer
//exe, so the client archive is selected by name.
const BEPINEX_NEXUS_PATTERN = /^Romestead BepInEx Mod Loader \(Windows\)/i;
const MELON_PAGE_NO = 0;
const MELON_FILE_NO = 0;
const MELON_DOMAIN = GAME_ID;
const MELON_NEXUS_PATTERN = null;
const useMelonNightly = false; //use Nightly build of MelonLoader?
if (isXna) {
  //set parameters for XNA game
  loaderChoice = false; //only BepInEx works for XNA - MelonLoader is Unity-only
  recommendedLoader = "bep";
  //XNA/.NET games need BepInEx 6, which only ever ships as a Bleeding Edge build - 6.x has never
  //had a stable release, and the 5.x line on GitHub is Unity Mono only. 'il2cpp' is this
  //template's name for that BE route; it does not mean the game uses Unity's IL2CPP backend.
  //Set BEPINEX_BE_ARTIFACT below to the .NET build the game needs.
  BEPINEX_BUILD = "il2cpp";
  //Both in-game config editors are Unity-only builds, so neither can load here.
  allowBepCfgMan = false;
  allowMelPrefMan = false;
  allowMelonNexus = false;
}

//A loader served from the game's own Nexus page is a game-specific fork: there is no upstream
//release feed to resolve or version-check against, whatever the engine is.
const bepinexFromNexus = BEPINEX_PAGE_NO !== 0 && allowBepinexNexus;
const melonFromNexus = MELON_PAGE_NO !== 0 && allowMelonNexus;

// -- END EDIT ZONE -- /////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////

let GAME_PATH = "";
let STAGING_FOLDER = "";
let DOWNLOAD_FOLDER = "";
let GAME_VERSION = "";
let bepinexInstalled = false;
let melonInstalled = false;
let customInstalled = false;
const APPMANIFEST_FILE = "appxmanifest.xml";

//Config and save paths
const CONFIG_ID = `${GAME_ID}-config`;
const CONFIG_HIVE = "HKEY_CURRENT_USER";
const CONFIG_KEY = `Software\\${DEV_REGSTRING}\\${GAME_REGSTRING}`;
const CONFIG_REGPATH_FULL = `${CONFIG_HIVE}\\${CONFIG_KEY}`; //*/
const CONFIG_FOLDER = path.join(LOCALLOW, DEV_REGSTRING, GAME_REGSTRING);
let USERID_FOLDER = "";
if (hasUserIdFolder) {
  try {
    const CONFIG_ARRAY = fs.readdirSync(CONFIG_FOLDER);
    USERID_FOLDER = CONFIG_ARRAY.find((entry) => isDir(CONFIG_FOLDER, entry));
  } catch {
    USERID_FOLDER = "";
  }
  if (USERID_FOLDER === undefined) {
    USERID_FOLDER = "";
  } //*/
}
const CONFIG_PATH = path.join(CONFIG_FOLDER, USERID_FOLDER, CONFIG_FOLDERNAME);
const CONFIG_FILES = ["settings.json"];

const SAVE_ID = `${GAME_ID}-save`;
const SAVE_NAME = "Save";
const SAVE_PATH_DEFAULT = path.join(
  LOCALLOW,
  DEV_REGSTRING,
  GAME_REGSTRING,
  USERID_FOLDER,
  SAVE_FOLDERNAME,
);
const SAVE_PATH_XBOX = path.join(
  LOCALAPPDATA,
  "Packages",
  `${XBOXAPP_ID}_${XBOX_PUB_ID}`,
  "SystemAppData",
  "wgs",
); //XBOX Version
let SAVE_PATH = SAVE_PATH_DEFAULT;
const SAVE_FILES = ["XXX.XXX"];
const SAVE_EXTS = [".XXX"];

//info for modtypes, installers, and tools
const BEPINEX_ID = `${GAME_ID}-bepinex`;
const BEPINEX_NAME = "BepInEx Injector";
//XNA/.NET games have no Unity player to intercept, so a game-specific fork hooks a DLL the game
//itself loads. CHANGE the XNA name to whatever the fork actually ships.
const BEPINEX_DLL_FILE = isXna ? "d3d11.dll" : "winhttp.dll";
let BEPINEX_FILE = "BepInEx.Core.dll";
let BEP_INDICATOR_FILE = path.join("BepInEx", "core", BEPINEX_FILE);
if (BEPINEX_BUILD === "mono" && !isXna) {
  //BepInEx 5 name - an XNA fork is BepInEx 6, so it keeps BepInEx.Core.dll
  BEPINEX_FILE = "BepInEx.dll";
  BEP_INDICATOR_FILE = path.join("BepInEx", "core", BEPINEX_FILE);
}
const BEPINEX_FOLDER = "BepInEx";
const BEP_STRING = "BepInEx";
const BEP_PATCHER_STRING = "BepInEx.Preloader.Core.Patching";

const BEPINEX_ARC_NAME = `BepInEx_win_${ARCH}_${BEP_VER}.zip`; //mono release asset - the auto-downloader matches the current one by pattern
const BEPINEX_URL_API = `https://api.github.com/repos/BepInEx/BepInEx`;
//Which Bleeding Edge artifact this game takes. Every build publishes one per runtime, and the
//prefix identifies the runtime rather than the game:
//  Unity IL2CPP      BepInEx-Unity.IL2CPP-win-x64 / -win-x86
//  .NET Framework    BepInEx-NET.Framework-net35 / -net40 / -net452, all win-x86
//  .NET Core / 5+    BepInEx-NET.CoreCLR-net6.0 / -netcoreapp3.1, both win-x64
//An XNA/FNA/MonoGame title takes one of the NET.* rows - CHANGE the XNA value to the target
//framework the game actually builds against.
let BEPINEX_BE_ARTIFACT = `BepInEx-Unity.IL2CPP-win-${ARCH}`;
if (isXna) {
  BEPINEX_BE_ARTIFACT = `BepInEx-NET.Framework-net452-win-x86`;
}
const BEPINEX_BE_PATTERN = new RegExp(`^${BEPINEX_BE_ARTIFACT.replace(/[.]/g, "\\.")}-`, "i");
//Bleeding Edge artifact for the build recorded above. Only used as the fallback when the
//builds.bepinex.dev index page cannot be reached - normally the newest build is resolved from it.
const BEPINEX_URL = `https://builds.bepinex.dev/projects/bepinex_be/${BEP_BE_VER}/${BEPINEX_BE_ARTIFACT}-6.0.0-be.${BEP_BE_VER}%2B${BEP_BE_COMMIT}.zip`;

let MELON_STRING = "IL2CPP";
if (BEPINEX_BUILD === "mono") {
  MELON_STRING = "Mono";
}
const MELON_ID = `${GAME_ID}-melonloader`;
const MELON_NAME = "MelonLoader";
const MELON_ZIP = `MelonLoader.${ARCH}.zip`;
const MELON_URL_API = `https://api.github.com/repos/LavaGang/MelonLoader`;
//nightly builds are CI artifacts of the alpha-development branch, served through nightly.link
const MELON_NIGHTLY_ZIP = `MelonLoader.Windows.${ARCH}.CI.Release.zip`;
const MELON_URL_NIGHTLY = `https://nightly.link/LavaGang/MelonLoader/workflows/build/alpha-development/${MELON_NIGHTLY_ZIP}`;
const MELON_NIGHTLY_WORKFLOW = "build.yml";
const MELON_NIGHTLY_BRANCH = "alpha-development";
const MELON_FILE = "MelonLoader.dll";
const MELON_DLL_FILES = ["winhttp.dll", "version.dll"]; //proxy dll: winhttp.dll from MelonLoader 0.7.4, version.dll in older and custom builds
const MELON_FOLDER = "MelonLoader";
const MEL_STRING = "MelonLoader";
const MEL_PLUGIN_STRING = "MelonPlugin";
const MELON_INDICATOR_FILE = path.join("MelonLoader", "net6", MELON_FILE);
const MELON_DOTNET_VER = "6";
const MELON_DOTNET_URL = `https://dotnet.microsoft.com/download/dotnet/${MELON_DOTNET_VER}.0`; //required for MelonLoader on IL2CPP games
const DOTNET_REG_HIVE = "HKEY_LOCAL_MACHINE";
const DOTNET_REG_KEY = `SOFTWARE\\WOW6432Node\\dotnet\\Setup\\InstalledVersions\\x64\\sharedfx\\Microsoft.WindowsDesktop.App`;

const ROOT_ID = `${GAME_ID}-root`;
const ROOT_NAME = "Root Folder";

const ASSEMBLY_ID = `${GAME_ID}-assemblydll`;
const ASSEMBLY_NAME = "Assembly DLL Mod";
let ASSEMBLY_PATH = ".";
let ASSEMBLY_FILES = ["GameAssembly.dll"];
if (isXna) {
  //a .NET game's own code is a managed dll beside the executable, not under Managed
  ASSEMBLY_PATH = ".";
  ASSEMBLY_FILES = [`${GAME_STRING}.dll`];
} else if (BEPINEX_BUILD === "mono") {
  ASSEMBLY_PATH = path.join(DATA_FOLDER, "Managed");
  ASSEMBLY_FILES = ["Assembly-CSharp.dll", "Assembly-CSharp-firstpass.dll"];
}

const ASSETS_ID = `${GAME_ID}-assets`;
const ASSETS_NAME = "Assets/Resources File";
let ASSETS_PATH = DATA_FOLDER;
const ASSETS_EXTS = [".assets", ".resource", ".ress"];

const PLUGIN_EXTS = [".dll"];
const PACKAGE_META_FILES = ["manifest.json", "icon.png"]; //Thunderstore package metadata - never read by BepInEx

const BEPINEX_MOD_ID = `${GAME_ID}-bepinexmod`;
const BEPINEX_MOD_NAME = "BepInEx Mod";
const BEPINEX_MOD_PATH = BEPINEX_FOLDER;
const BEPINEX_MOD_FOLDERS = ["plugins", "patchers", "config"];

const MELON_MOD_ID = `${GAME_ID}-melonmod`;
const MELON_MOD_NAME = "MelonLoader Mod";
const MELON_MOD_PATH = ".";
const MELON_MOD_FOLDERS = ["mods", "plugins", "userdata", "userlibs"];

const BEPINEX_PLUGINS_ID = `${GAME_ID}-bepinex-plugins`;
const BEPINEX_PLUGINS_NAME = "BepInEx Plugins";
const BEPINEX_PLUGINS_FOLDER = "plugins";
const BEPINEX_PLUGINS_PATH = path.join(BEPINEX_FOLDER, BEPINEX_PLUGINS_FOLDER);

const BEPINEX_PATCHERS_ID = `${GAME_ID}-bepinex-patchers`;
const BEPINEX_PATCHERS_NAME = "BepInEx Patchers";
const BEPINEX_PATCHERS_FOLDER = "patchers";
const BEPINEX_PATCHERS_PATH = path.join(BEPINEX_FOLDER, BEPINEX_PATCHERS_FOLDER);

const BEPINEX_CONFIG_ID = `${GAME_ID}-bepinex-config`;
const BEPINEX_CONFIG_NAME = "BepInEx Config";
const BEPINEX_CONFIG_FOLDER = "config";
const BEPINEX_CONFIG_PATH = path.join(BEPINEX_FOLDER, BEPINEX_CONFIG_FOLDER);

const MELON_MODS_ID = `${GAME_ID}-melonloader-mods`;
const MELON_MODS_NAME = "MelonLoader Mods";
const MELON_MODS_FOLDER = "Mods";
const MELON_MODS_PATH = MELON_MODS_FOLDER;

const MELON_PLUGINS_ID = `${GAME_ID}-melonloader-plugins`;
const MELON_PLUGINS_NAME = "MelonLoader Plugins";
const MELON_PLUGINS_FOLDER = "Plugins";
const MELON_PLUGINS_PATH = MELON_PLUGINS_FOLDER;

const MELON_CONFIG_ID = `${GAME_ID}-melonloader-config`;
const MELON_CONFIG_NAME = "MelonLoader Config";
const MELON_CONFIG_FOLDER = "UserData";
const MELON_CONFIG_PATH = MELON_CONFIG_FOLDER;

const MELON_USERLIB_ID = `${GAME_ID}-melonloader-userlibs`;
const MELON_USERLIB_NAME = "MelonLoader UserLibs";
const MELON_USERLIB_FOLDER = "UserLibs";
const MELON_USERLIB_PATH = MELON_USERLIB_FOLDER;

const BEPCFGMAN_ID = `${GAME_ID}-bepcfgman`;
const BEPCFGMAN_NAME = "BepInExConfigManager";
const BEPCFGMAN_PATH = BEPINEX_MOD_PATH;
const BEPCFGMAN_FILE = `configurationmanager.dll`; //lowercased
//mono games take the BepInEx 5 build of ConfigurationManager, IL2CPP games the IL2CPP build
const BEPCFGMAN_VARIANT = BEPINEX_BUILD === "mono" ? "BepInEx5" : "IL2CPP";
const BEPCFGMAN_ARCHIVE_NAME = `BepInEx.ConfigurationManager_${BEPCFGMAN_VARIANT}_v`;
const BEPCFGMAN_ARC_NAME = `${BEPCFGMAN_ARCHIVE_NAME}${BEPCFGMAN_VER}.zip`;
const BEPCFGMAN_URL_API = `https://api.github.com/repos/BepInEx/BepInEx.ConfigurationManager`;

const MELONPREFMAN_ID = `${GAME_ID}-melonprefman`;
const MELONPREFMAN_NAME = "MelonPreferencesManager";
const MELONPREFMAN_PATH = MELON_MODS_PATH;
const MELONPREFMAN_ARC_NAME = `MelonPrefManager.${MELON_STRING}.dll`; //naked dll release asset
const MELONPREFMAN_URL_API = `https://api.github.com/repos/Bluscream/MelonPreferencesManager`;
const MELONPREFMAN_STRING = "melonprefmanager";
const MELONPREFMAN_FILE = `${MELONPREFMAN_STRING}.${BEPINEX_BUILD}.dll`; //lowercased - naked dll on GitHub

// REQUIREMENTS ///////////////////////////////////////////////////////////////////////////////////////
//Each loader/plugin the extension can install for the user. Only ONE loader is ever passed to
//download() at a time - see getRequirements() - because installing BepInEx and MelonLoader together
//breaks the game.

const MELON_REQUIREMENTS = [
  {
    archiveFileName: MELON_ZIP,
    modType: MELON_ID,
    assemblyFileName: MELON_FILE,
    userFacingName: MELON_NAME,
    githubUrl: MELON_URL_API,
    findMod: (api) => findModByFile(api, MELON_ID, MELON_FILE),
    findDownloadId: (api) => findDownloadIdByFile(api, MELON_ZIP),
    //no capture group - the release tag carries the version, the asset name does not. The extension
    //is anchored so a future MelonLoader.x64.CI.zip cannot be selected instead.
    fileArchivePattern: new RegExp(`^MelonLoader\\.${ARCH}\\.zip$`, "i"),
    resolveVersion: (api) => resolveVersionByModVersion(api, MELON_REQUIREMENTS[0]),
    autoInstall: false, //the loader choice dialog installs this, never the update check
    //pinVersion: '0.7.3', //hold at this release - update checks go silent once it is installed
    //pinTag: 'v0.7.3', //only if the tag is not just pinVersion (the other 'v' spelling is retried automatically)
  },
];

//MelonLoader nightly (useMelonNightly). The alpha-development builds are GitHub Actions CI
//artifacts rather than releases, so this requirement runs in the module's nightly mode: identity
//comes from the newest successful workflow run and is compared by run number. Kept as its own
//array so the stable-release path above is untouched while the toggle is off.
const MELON_NIGHTLY_REQUIREMENTS = [
  {
    archiveFileName: MELON_NIGHTLY_ZIP,
    modType: MELON_ID,
    assemblyFileName: MELON_FILE,
    userFacingName: MELON_NAME,
    githubUrl: MELON_URL_API,
    nightlyUrl: MELON_URL_NIGHTLY, //presence of this field switches the requirement to nightly mode
    nightlyWorkflow: MELON_NIGHTLY_WORKFLOW,
    nightlyBranch: MELON_NIGHTLY_BRANCH,
    findMod: (api) => findModByFile(api, MELON_ID, MELON_FILE),
    //no findDownloadId: the artifact file name is the same for every CI run, so a matching local
    //archive is a stale build - the module always re-resolves the newest run instead
    resolveVersion: (api) => resolveVersionByNightlyRun(api, MELON_NIGHTLY_REQUIREMENTS[0]),
    autoInstall: false, //the loader choice dialog installs this, never the update check
    //pinVersion has no effect here - nightly.link only ever serves the newest run's artifact
  },
];

//BepInEx mono (GitHub releases). IL2CPP games use BEPINEX_BE_REQUIREMENTS below instead.
const BEPINEX_REQUIREMENTS = [
  {
    archiveFileName: BEPINEX_ARC_NAME,
    modType: BEPINEX_ID,
    assemblyFileName: BEPINEX_FILE,
    userFacingName: BEPINEX_NAME,
    githubUrl: BEPINEX_URL_API,
    findMod: (api) => findModByFile(api, BEPINEX_ID, BEPINEX_FILE),
    findDownloadId: (api) => findDownloadIdByFile(api, BEPINEX_ARC_NAME),
    //selects the win-x64 asset over its linux/macos/Patcher siblings
    fileArchivePattern: new RegExp(`^BepInEx_win_${ARCH}_`, "i"),
    //no capture group - the release tag carries the version (v5.4.23.5), and the module maps a
    //fourth segment onto a prerelease identifier (5.4.23-5), so every 5.4.23.x bump now compares
    //as newer. The mod list shows the release version rather than an asset upload timestamp.
    resolveVersion: (api) => resolveVersionByModVersion(api, BEPINEX_REQUIREMENTS[0]),
    autoInstall: false,
    //pinVersion: BEP_VER, //hold at this release - update checks go silent once it is installed
  },
];

//BepInEx Bleeding Edge (builds.bepinex.dev). IL2CPP only - delete this block in a mono extension.
const BEPINEX_BE_REQUIREMENTS = [
  {
    //no g flag - the module calls .test() per artifact and a stateful RegExp would misfire
    artifactPattern: BEPINEX_BE_PATTERN,
    modType: BEPINEX_ID,
    userFacingName: BEPINEX_NAME,
    fallbackBuild: BEP_BE_VER, //recorded when the index page is unreachable
    fallbackArtifactUrl: BEPINEX_URL,
    autoInstall: false,
    //pinVersion: BEP_BE_VER, //hold at this build - update checks go silent once it is installed
    //pinArtifactUrl: BEPINEX_URL, //only needed if the pinned build has scrolled off the index page
  },
];

const BEPCFGMAN_REQUIREMENTS = [
  {
    archiveFileName: BEPCFGMAN_ARC_NAME,
    modType: BEPCFGMAN_ID,
    assemblyFileName: BEPCFGMAN_FILE,
    userFacingName: BEPCFGMAN_NAME,
    githubUrl: BEPCFGMAN_URL_API,
    findMod: (api) => findModByFile(api, BEPCFGMAN_ID, BEPCFGMAN_FILE),
    findDownloadId: (api) => findDownloadIdByFile(api, BEPCFGMAN_ARC_NAME),
    //v19.0 is 2-segment; the third group stays optional for a future 19.0.1 style tag
    fileArchivePattern: new RegExp(
      `^BepInEx\\.ConfigurationManager_${BEPCFGMAN_VARIANT}_v(\\d+\\.\\d+(?:\\.\\d+)?)`,
      "i",
    ),
    resolveVersion: (api) => resolveVersionByPattern(api, BEPCFGMAN_REQUIREMENTS[0]),
    autoInstall: false, //the notification/toolbar action installs this - omit in extensions that auto-install it
    //pinVersion: BEPCFGMAN_VER, //the tag is 'v<version>', reached by the automatic 'v' retry
  },
];

//MelonPreferencesManager ships a naked .dll, which Vortex's archive install pipeline cannot handle.
//directCopyAsMod puts the file in a managed mod's staging folder instead, so it deploys through
//MELONPREFMAN_ID and shows up in the mod list like any other mod - with its version, an
//enable/disable toggle and a working Remove.
const MELONPREFMAN_REQUIREMENTS = [
  {
    archiveFileName: MELONPREFMAN_ARC_NAME,
    userFacingName: MELONPREFMAN_NAME,
    githubUrl: MELONPREFMAN_URL_API,
    directCopyAsMod: true,
    modType: MELONPREFMAN_ID, //required in this mode - the mod type is what decides where the file deploys
    assemblyFileName: MELONPREFMAN_FILE,
    findMod: (api) => findModByFile(api, MELONPREFMAN_ID, MELONPREFMAN_FILE),
    //both assets differ only by variant - anchor both ends
    fileArchivePattern: new RegExp(`^MelonPrefManager\\.${MELON_STRING}\\.dll$`, "i"),
    resolveVersion: (api) => resolveVersionByModVersion(api, MELONPREFMAN_REQUIREMENTS[0]),
    //legacy loose copy written by the old direct-copy mode and the pre-port hand-rolled code -
    //deleted once, when the managed mod is created. Placeholder only: GAME_PATH is '' at module
    //load, so setup() reassigns it.
    directCopyPath: path.join(GAME_PATH, MELON_MODS_PATH, MELONPREFMAN_FILE),
    autoInstall: false,
    //pinVersion: '1.3.1', //this repo's tags have no 'v' prefix
  },
];

//Mod Settings Menu - a BepInEx plugin published only on Romestead's own Nexus page (romestead/mods/8).
//The archive already contains the "BepInEx\plugins" folder structure, so it deploys the same way
//the BepInEx loader itself does - see MODSETTINGSMENU modType below and installModSettingsMenu().
const MODSETTINGSMENU_ID = `${GAME_ID}-modsettingsmenu`;
const MODSETTINGSMENU_NAME = "Mod Settings Menu";
const MODSETTINGSMENU_FILE = "modsettingsmenu.dll"; //lowercased
const MODSETTINGSMENU_PAGE_NO = 8; //"Mod Settings Menu"
const MODSETTINGSMENU_FILE_NO = 364; //fallback: 1.1.2 "ModSettingsMenu"
const MODSETTINGSMENU_DOMAIN = GAME_ID;
//The page also publishes example/localization mods under the same file category - anchor on the
//exact display name so those never get picked up instead. See BEPINEX_NEXUS_PATTERN.
const MODSETTINGSMENU_NEXUS_PATTERN = /^ModSettingsMenu$/i;

const BEP_CONFIG_FILE = "BepInEx.cfg";
const BEP_CONFIG_FILEPATH = path.join(BEPINEX_CONFIG_PATH, BEP_CONFIG_FILE);
const MEL_CONFIG_FILE = "Loader.cfg";
const MEL_CONFIG_FILEPATH = path.join(MELON_CONFIG_PATH, MEL_CONFIG_FILE);

const BEP_LOG_FILE = "LogOutput.log";
const BEP_LOG_FILEPATH = path.join(BEPINEX_FOLDER, BEP_LOG_FILE);
const MEL_LOG_FILE = "Latest.log";
const MEL_LOG_FILEPATH = path.join(MELON_FOLDER, MEL_LOG_FILE);

//custom mods (that change directory based on loader)
const CUSTOM_ID = `${GAME_ID}-custommod`;
const CUSTOM_NAME = "XXX";
const CUSTOM_FOLDER = "XXX";
const CUSTOM_PATH_BEPINEX = path.join(BEPINEX_PLUGINS_PATH, CUSTOM_FOLDER);
const CUSTOM_PATH_MELON = path.join(MELON_MODS_PATH, CUSTOM_FOLDER);
let CUSTOM_PATH = "";
/*const CUSTOM_PATH_BEPINEX = path.join(BEPINEX_PLUGINS_PATH);
const CUSTOM_PATH_MELON = path.join(MELON_MODS_PATH); //*/
const CUSTOM_STRING = ".custom.json";
const CUSTOM_EXTS = [".json"];

const DEPLOY_FILE = `vortex.deployment.${CUSTOM_ID}.json`;
const CUSTOM_DEPLOYFILE_BEPINEX = path.join(CUSTOM_PATH_BEPINEX, DEPLOY_FILE);
const CUSTOM_DEPLOYFILE_MELON = path.join(CUSTOM_PATH_MELON, DEPLOY_FILE);

//Save Editor
const SAVEEDITOR_ID = `${GAME_ID}-saveeditor`;
const SAVEEDITOR_NAME = "Save Editor";
const SAVEEDITOR_EXEC = "XXX.exe";

//Custom mod loader
const CUSTOMLOADER_ID = `${GAME_ID}-customloader`;
const CUSTOMLOADER_NAME = "XXX";
const CUSTOMLOADER_EXEC = "XXX.exe";
const CUSTOMLOADER_FILE = "XXX.dll";
const CUSTOMLOADER_MARKER_FILE = "XXX.dll";
const CUSTOMLOADER_MARKER_PATH = path.join(DATA_FOLDER, "Managed", CUSTOMLOADER_MARKER_FILE);
const CUSTOMLOADER_FOLDER = "XXX";
const CUSTOMLOADER_PAGE_NO = 0;
const CUSTOMLOADER_FILE_NO = 0;
const CUSTOMLOADER_DOMAIN = GAME_ID;
const CUSTOMLOADER_NEXUS_PATTERN = null; //see BEPINEX_NEXUS_PATTERN
const CUSTOMLOADER_FILES_ARRAY = ["winhttp.dll", CUSTOMLOADER_MARKER_PATH];

const CUSTOMLOADER_MOD_ID = `${GAME_ID}-customloadermod`;
const CUSTOMLOADER_MOD_NAME = "XXX Mod";
const CUSTOMLOADER_MOD_PATH = ".";
const CUSTOMLOADER_MOD_FOLDERS = ["mods"];

const CUSTOMLOADER_PLUGIN_ID = `${GAME_ID}-customloaderplugin`;
const CUSTOMLOADER_PLUGIN_NAME = "XXX Plugin";
const CUSTOMLOADER_PLUGIN_PATH = path.join("XXX");
const CUSTOMLOADER_PLUGIN_FOLDERS = ["XXX"];
const CUSTOM_PLUGIN_STRING = "XXX"; //string to ID Custom plugin file

// -- START EDIT ZONE -- ///////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////

//Texture Replacer (BepInEx plugin) textures - the plugin loads every .png under this folder,
//subfolders included, and matches each by file name to an in-game texture
const TEXTURES_ID = `${GAME_ID}-texturereplacer`;
const TEXTURES_NAME = "Texture Replacer Textures";
const TEXTURES_FOLDER = "TextureReplacer";
const TEXTURES_PATH = path.join(BEPINEX_PLUGINS_PATH, TEXTURES_FOLDER);
const TEXTURES_EXTS = [".png"];
const TEXTURES_STRING = "XXX"; //file name prefix of the game's textures (lowercased)

const MOD_PATH_DEFAULT = ".";
let REQ_FILE = EXEC;
if (multiExe) {
  REQ_FILE = path.join(ASSEMBLY_PATH, ASSEMBLY_FILES[0]);
}
const PARAMETERS_STRING = "";
const PARAMETERS = [PARAMETERS_STRING];

const IGNORE_CONFLICTS = [
  path.join("**", "manifest.json"),
  path.join("**", "icon.png"),
  path.join("**", "change?([-_ ])log!(*.*)"),
  path.join("**", "change?([-_ ])log*.{txt,md,rtf,pdf,html,htm}"),
  path.join("**", "read?([-_ ])me!(*.*)"),
  path.join("**", "read?([-_ ])me*.{txt,md,rtf,pdf,html,htm}"),
  path.join("**", "license!(*.*)"),
  path.join("**", "license*.{txt,md,rtf,pdf,html,htm}"),
];
const IGNORE_DEPLOY = [
  path.join("**", "change?([-_ ])log!(*.*)"),
  path.join("**", "change?([-_ ])log*.{txt,md,rtf,pdf,html,htm}"),
  path.join("**", "read?([-_ ])me!(*.*)"),
  path.join("**", "read?([-_ ])me*.{txt,md,rtf,pdf,html,htm}"),
  path.join("**", "license!(*.*)"),
  path.join("**", "license*.{txt,md,rtf,pdf,html,htm}"),
];
//setup() calls ensureDirWritable on every entry, which CREATES them - so a folder listed here for a
//loader the game cannot run leaves junk directories in the game install.
let MODTYPE_FOLDERS = [BEPINEX_PATCHERS_PATH, BEPINEX_PLUGINS_PATH, BEPINEX_CONFIG_PATH];
if (!isXna) {
  MODTYPE_FOLDERS.push(MELON_PLUGINS_PATH, MELON_MODS_PATH, MELON_CONFIG_PATH, MELON_USERLIB_PATH);
}
if (hasCustomMods) {
  MODTYPE_FOLDERS.push(CUSTOM_PATH_BEPINEX, CUSTOM_PATH_MELON);
}
if (hasCustomLoader) {
  MODTYPE_FOLDERS.push(CUSTOMLOADER_PLUGIN_PATH);
}
if (hasTextureReplacer) {
  MODTYPE_FOLDERS.push(TEXTURES_PATH);
}

// -- END EDIT ZONE -- /////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////

//Filled in from info above
const spec = {
  game: {
    id: GAME_ID,
    name: GAME_NAME,
    shortName: GAME_NAME_SHORT,
    //"parameters": PARAMETERS,
    logo: `${GAME_ID}.jpg`,
    mergeMods: true,
    requiresCleanup: true,
    modPath: MOD_PATH_DEFAULT,
    modPathIsRelative: true,
    requiredFiles: [REQ_FILE],
    compatible: {
      dinput: false,
      enb: false,
    },
    details: {
      steamAppId: +STEAMAPP_ID,
      gogAppId: GOGAPP_ID,
      epicAppId: EPICAPP_ID,
      xboxAppId: XBOXAPP_ID,
      supportsSymlinks: allowSymlinks,
      ignoreConflicts: IGNORE_CONFLICTS,
      ignoreDeploy: IGNORE_DEPLOY,
    },
    environment: {
      SteamAPPId: STEAMAPP_ID,
      GogAPPId: GOGAPP_ID,
      EpicAPPId: EPICAPP_ID,
      XboxAPPId: XBOXAPP_ID,
    },
  },
  modTypes: [
    {
      id: BEPINEX_MOD_ID,
      name: BEPINEX_MOD_NAME,
      priority: "high",
      targetPath: path.join("{gamePath}", BEPINEX_MOD_PATH),
    },
    {
      id: BEPINEX_PLUGINS_ID,
      name: BEPINEX_PLUGINS_NAME,
      priority: "high",
      targetPath: path.join("{gamePath}", BEPINEX_PLUGINS_PATH),
    },
    {
      id: BEPINEX_PATCHERS_ID,
      name: BEPINEX_PATCHERS_NAME,
      priority: "high",
      targetPath: path.join("{gamePath}", BEPINEX_PATCHERS_PATH),
    },
    {
      id: BEPINEX_CONFIG_ID,
      name: BEPINEX_CONFIG_NAME,
      priority: "high",
      targetPath: path.join("{gamePath}", BEPINEX_CONFIG_PATH),
    },
    {
      id: BEPCFGMAN_ID,
      name: BEPCFGMAN_NAME,
      priority: "high",
      targetPath: path.join("{gamePath}", BEPCFGMAN_PATH),
    },
    {
      id: ROOT_ID,
      name: ROOT_NAME,
      priority: "high",
      targetPath: "{gamePath}",
    },
    {
      id: MODSETTINGSMENU_ID,
      name: MODSETTINGSMENU_NAME,
      priority: "high",
      targetPath: "{gamePath}",
    },
    {
      id: BEPINEX_ID,
      name: BEPINEX_NAME,
      priority: "low",
      targetPath: "{gamePath}",
    },
  ],
  discovery: {
    ids: DISCOVERY_IDS_ACTIVE,
    names: [],
  },
};

//Append MelonLoader mod types when the game can actually run MelonLoader - registering them for a
//loader the game cannot run would only add dead clutter (see the matching !isXna installer gate below)
if (!isXna) {
  spec.modTypes.push({
    id: MELON_MOD_ID,
    name: MELON_MOD_NAME,
    priority: "high",
    targetPath: path.join("{gamePath}", MELON_MOD_PATH),
  });
  spec.modTypes.push({
    id: MELON_MODS_ID,
    name: MELON_MODS_NAME,
    priority: "high",
    targetPath: path.join("{gamePath}", MELON_MODS_PATH),
  });
  spec.modTypes.push({
    id: MELON_PLUGINS_ID,
    name: MELON_PLUGINS_NAME,
    priority: "high",
    targetPath: path.join("{gamePath}", MELON_PLUGINS_PATH),
  });
  spec.modTypes.push({
    id: MELON_CONFIG_ID,
    name: MELON_CONFIG_NAME,
    priority: "high",
    targetPath: path.join("{gamePath}", MELON_CONFIG_PATH),
  });
  spec.modTypes.push({
    id: MELON_USERLIB_ID,
    name: MELON_USERLIB_NAME,
    priority: "high",
    targetPath: path.join("{gamePath}", MELON_USERLIB_PATH),
  });
  spec.modTypes.push({
    id: MELONPREFMAN_ID,
    name: MELONPREFMAN_NAME,
    priority: "high",
    targetPath: path.join("{gamePath}", MELONPREFMAN_PATH),
  });
  spec.modTypes.push({
    id: MELON_ID,
    name: MELON_NAME,
    priority: "low",
    targetPath: "{gamePath}",
  });
}
if (hasTextureReplacer) {
  spec.modTypes.push({
    id: TEXTURES_ID,
    name: TEXTURES_NAME,
    priority: "high",
    targetPath: path.join("{gamePath}", TEXTURES_PATH),
  });
}

//3rd party tools and launchers
let tools = [
  {
    id: `${GAME_ID}-customlaunch`,
    name: `Custom Launch`,
    logo: `exec.png`,
    executable: () => EXEC,
    requiredFiles: [EXEC],
    detach: true,
    relative: true,
    exclusive: true,
    shell: true,
    //defaultPrimary: true,
    //parameters: PARAMETERS,
  }, //*/
  /*{
    id: SAVEEDITOR_ID,
    name: SAVEEDITOR_NAME,
    logo: `saveeditor.png`,
    executable: () => SAVEEDITOR_EXEC,
    requiredFiles: [SAVEEDITOR_EXEC],
    detach: true,
    relative: true,
    exclusive: false,
    //shell: true,
    //parameters: [],
  }, //*/
];

if (multiExe) {
  tools.push({
    id: `${GAME_ID}-customlaunchalt`,
    name: `Custom Launch`,
    logo: `exec.png`,
    executable: () => EXEC_ALT,
    requiredFiles: [EXEC_ALT],
    detach: true,
    relative: true,
    exclusive: true,
    shell: true,
    //defaultPrimary: true,
    parameters: PARAMETERS,
  });
}
if (customLoaderInstaller) {
  tools.push({
    id: CUSTOMLOADER_ID,
    name: `${CUSTOMLOADER_NAME} Installer`,
    logo: `customloader.png`,
    executable: () => path.join(CUSTOMLOADER_FOLDER, CUSTOMLOADER_EXEC),
    requiredFiles: [path.join(CUSTOMLOADER_FOLDER, CUSTOMLOADER_EXEC)],
    detach: true,
    relative: true,
    exclusive: true,
    //shell: true,
    //parameters: [],
  });
}

// BASIC FUNCTIONS //////////////////////////////////////////////////////////////

function isDir(folder, file) {
  const stats = fs.statSync(path.join(folder, file));
  return stats.isDirectory();
}

function statCheckSync(gamePath, file) {
  try {
    fs.statSync(path.join(gamePath, file));
    return true;
  } catch {
    return false;
  }
}
async function statCheckAsync(gamePath, file) {
  try {
    await fsp.stat(path.join(gamePath, file));
    return true;
  } catch {
    return false;
  }
}

//Set mod type priorities
function modTypePriority(priority) {
  return {
    high: 30,
    low: 75,
  }[priority];
}

//Replace folder path string placeholders with actual folder paths
function pathPattern(api, game, pattern) {
  try {
    var _a;
    return template(pattern, {
      gamePath:
        (_a = api.getState().settings.gameMode.discovered[game.id]) === null || _a === void 0
          ? void 0
          : _a.path,
      documents: util.getVortexPath("documents"),
      localAppData: util.getVortexPath("localAppData"),
      appData: util.getVortexPath("appData"),
    });
  } catch (err) {
    //this happens if the executable comes back as "undefined", usually caused by the Xbox app locking down the folder
    api.showErrorNotification(
      "Failed to locate executable. Please launch the game at least once.",
      err,
    );
  }
}

//Set the mod path for the game
function makeGetModPath(api, gameSpec) {
  return () =>
    gameSpec.game.modPathIsRelative !== false
      ? gameSpec.game.modPath || "."
      : pathPattern(api, gameSpec.game, gameSpec.game.modPath);
}

//Find game installation directory
function makeFindGame(api, gameSpec) {
  return () =>
    util.GameStoreHelper.findByAppId(gameSpec.discovery.ids).then((game) => game.gamePath);
}

//Set launcher requirements
async function requiresLauncher(gamePath, store) {
  //*
  if (store === "steam") {
    return Promise.resolve({
      launcher: "steam",
    });
  } //*/
  if (store === "xbox" && DISCOVERY_IDS_ACTIVE.includes(XBOXAPP_ID)) {
    return Promise.resolve({
      launcher: "xbox",
      addInfo: {
        appId: XBOXAPP_ID,
        parameters: [{ appExecName: XBOXEXECNAME }],
      },
    });
  } //*/
  if (store === "epic" && DISCOVERY_IDS_ACTIVE.includes(EPICAPP_ID)) {
    return Promise.resolve({
      launcher: "epic",
      addInfo: {
        appId: EPICAPP_ID,
      },
    });
  } //*/
  return Promise.resolve(undefined);
}

//Get correct save folder for game version
async function getSavePath(api) {
  GAME_PATH = getDiscoveryPath(api);
  if (hasXbox && (await statCheckAsync(GAME_PATH, EXEC_XBOX))) {
    SAVE_PATH = SAVE_PATH_XBOX;
    return SAVE_PATH;
  } else {
    SAVE_PATH = SAVE_PATH_DEFAULT;
    return SAVE_PATH;
  }
} //*/

//Get correct executable for game version
function getExecutable(discoveryPath) {
  if (!multiExe && !hasXbox) {
    //return immediately if only one exe filename for all versions
    return EXEC;
  }
  if (hasXbox && statCheckSync(discoveryPath, EXEC_XBOX)) {
    GAME_VERSION = "xbox";
    DATA_FOLDER = DATA_FOLDER_ALT;
    ASSETS_PATH = path.join(DATA_FOLDER, "Managed");
    if (BEPINEX_BUILD === "mono") {
      ASSEMBLY_PATH = path.join(DATA_FOLDER, "Managed");
    }
    VERSION_FILE_PATH = path.join(DATA_FOLDER, VERSION_FILE);
    SAVE_PATH = SAVE_PATH_XBOX;
    return EXEC_XBOX;
  }
  if (multiExe && statCheckSync(discoveryPath, EXEC_ALT)) {
    // Epic/GOG/Demo
    GAME_VERSION = ALT_VERSION;
    DATA_FOLDER = DATA_FOLDER_ALT;
    ASSETS_PATH = path.join(DATA_FOLDER, "Managed");
    if (BEPINEX_BUILD === "mono") {
      ASSEMBLY_PATH = path.join(DATA_FOLDER, "Managed");
    }
    VERSION_FILE_PATH = path.join(DATA_FOLDER, VERSION_FILE);
    return EXEC_ALT;
  }
  return EXEC;
}

//Get correct game version
async function setGameVersion(gamePath) {
  if (hasXbox && (await statCheckAsync(gamePath, EXEC_XBOX))) {
    GAME_VERSION = "xbox";
    DATA_FOLDER = DATA_FOLDER_ALT;
    ASSETS_PATH = path.join(DATA_FOLDER, "Managed");
    if (BEPINEX_BUILD === "mono") {
      ASSEMBLY_PATH = path.join(DATA_FOLDER, "Managed");
    }
    VERSION_FILE_PATH = path.join(DATA_FOLDER, VERSION_FILE);
    SAVE_PATH = SAVE_PATH_XBOX;
    return GAME_VERSION;
  }
  if (multiExe && (await statCheckAsync(gamePath, EXEC_ALT))) {
    // Epic/GOG
    GAME_VERSION = ALT_VERSION;
    DATA_FOLDER = DATA_FOLDER_ALT;
    ASSETS_PATH = path.join(DATA_FOLDER, "Managed");
    if (BEPINEX_BUILD === "mono") {
      ASSEMBLY_PATH = path.join(DATA_FOLDER, "Managed");
    }
    VERSION_FILE_PATH = path.join(DATA_FOLDER, VERSION_FILE);
    return GAME_VERSION;
  } else {
    GAME_VERSION = "default";
    return GAME_VERSION;
  }
}

//Get correct custom mod path for installed mod loader
function getCustomFolder(api, game) {
  GAME_PATH = getDiscoveryPath(api);
  if (GAME_PATH === undefined) {
    return "."; //fallback to root
  }
  bepinexInstalled = isBepinexInstalled(api, spec);
  melonInstalled = isMelonInstalled(api, spec);
  if (bepinexInstalled) {
    //remove melon deployment json file
    CUSTOM_PATH = CUSTOM_PATH_BEPINEX;
    try {
      fs.statSync(path.join(GAME_PATH, CUSTOM_DEPLOYFILE_MELON));
      fs.unlinkSync(path.join(GAME_PATH, CUSTOM_DEPLOYFILE_MELON));
    } catch (err) {
      //log('warn', `Failed to remove ${CUSTOMCHAR_DEPLOYFILE_MELON}: ${err.message}`);
    }
  }
  if (melonInstalled) {
    //remove BepInEx deployment json file
    CUSTOM_PATH = CUSTOM_PATH_MELON;
    try {
      fs.statSync(path.join(GAME_PATH, CUSTOM_DEPLOYFILE_BEPINEX));
      fs.unlinkSync(path.join(GAME_PATH, CUSTOM_DEPLOYFILE_BEPINEX));
    } catch {
      //log('warn', `Failed to remove ${CUSTOMCHAR_DEPLOYFILE_BEPINEX}: ${err.message}`);
    }
  }
  const folderPath = path.join(GAME_PATH, CUSTOM_PATH); //set the correct mod path
  return folderPath;
}

async function getAllFiles(dirPath) {
  let results = [];
  try {
    const entries = await fsp.readdir(dirPath);
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry);
      const stats = await fsp.stat(fullPath);
      if (stats.isDirectory()) {
        // Recursively get files from subdirectories
        const subDirFiles = await getAllFiles(fullPath);
        results = results.concat(subDirFiles);
      } else {
        // Add file to results
        results.push(fullPath);
      }
    }
  } catch (err) {
    log("warn", `Error reading directory ${dirPath}: ${err.message}`);
  }
  return results;
}

const getDiscoveryPath = (api) => {
  //get the game's discovered path
  const state = api.getState();
  const discovery = state?.settings?.gameMode?.discovered?.[GAME_ID] ?? {};
  return discovery === null || discovery === void 0 ? void 0 : discovery.path;
};

async function purge(api) {
  //useful to clear out mods prior to doing some action
  return new Promise((resolve, reject) =>
    api.events.emit("purge-mods", true, (err) => (err ? reject(err) : resolve())),
  );
}
async function deploy(api) {
  //useful to deploy mods after doing some action
  return new Promise((resolve, reject) =>
    api.events.emit("deploy-mods", (err) => (err ? reject(err) : resolve())),
  );
}

// MOD INSTALLER FUNCTIONS ///////////////////////////////////////////////////

//Test for BepinEx files
function testBepinex(files, gameId) {
  //const isMod = files.some(file => (path.basename(file) === BEPINEX_FILE));
  const isFolder = files.some((file) => path.basename(file) === BEPINEX_FOLDER);
  const isDll = files.some((file) => path.basename(file) === BEPINEX_DLL_FILE);
  let supported = gameId === spec.game.id && isFolder && isDll;

  // Test for a mod installer.
  if (
    supported &&
    files.find(
      (file) =>
        path.basename(file).toLowerCase() === "moduleconfig.xml" &&
        path.basename(path.dirname(file)).toLowerCase() === "fomod",
    )
  ) {
    supported = false;
  }

  return Promise.resolve({
    supported,
    requiredFiles: [],
  });
}

//Install BepInEx files
function installBepinex(files) {
  const MOD_TYPE = BEPINEX_ID;
  const modFile = files.find((file) => path.basename(file) === BEPINEX_DLL_FILE);
  const idx = modFile.lastIndexOf(path.basename(modFile));
  const rootPath = path.dirname(modFile);
  const rootPrefix = rootPath === "." ? "" : rootPath + path.sep;
  const setModTypeInstruction = { type: "setmodtype", value: MOD_TYPE };

  // Remove directories and anything that isn't in the rootPath.
  const filtered = files.filter((file) => !file.endsWith(path.sep) && file.startsWith(rootPrefix));
  const instructions = filtered.map((file) => {
    return {
      type: "copy",
      source: file,
      destination: path.join(file.substr(idx)),
    };
  });
  instructions.push(setModTypeInstruction);
  return Promise.resolve({ instructions });
}

//Test for Mod Settings Menu files - the archive already contains the "BepInEx\plugins" structure,
//same as the BepInEx loader's own release, so this mirrors testBepinex/installBepinex and is
//distinguished from it by ModSettingsMenu.dll instead of BEPINEX_DLL_FILE.
function testModSettingsMenu(files, gameId) {
  const isFolder = files.some((file) => path.basename(file) === BEPINEX_FOLDER);
  const isMod = files.some((file) => path.basename(file).toLowerCase() === MODSETTINGSMENU_FILE);
  let supported = gameId === spec.game.id && isFolder && isMod;

  // Test for a mod installer.
  if (
    supported &&
    files.find(
      (file) =>
        path.basename(file).toLowerCase() === "moduleconfig.xml" &&
        path.basename(path.dirname(file)).toLowerCase() === "fomod",
    )
  ) {
    supported = false;
  }

  return Promise.resolve({
    supported,
    requiredFiles: [],
  });
}

//Install Mod Settings Menu files
function installModSettingsMenu(files) {
  const MOD_TYPE = MODSETTINGSMENU_ID;
  const modFile = files.find((file) => path.basename(file) === BEPINEX_FOLDER);
  const idx = modFile.lastIndexOf(path.basename(modFile));
  const rootPath = path.dirname(modFile);
  const rootPrefix = rootPath === "." ? "" : rootPath + path.sep;
  const setModTypeInstruction = { type: "setmodtype", value: MOD_TYPE };

  // Remove directories and anything that isn't in the rootPath.
  const filtered = files.filter((file) => !file.endsWith(path.sep) && file.startsWith(rootPrefix));
  const instructions = filtered.map((file) => {
    return {
      type: "copy",
      source: file,
      destination: path.join(file.substr(idx)),
    };
  });
  instructions.push(setModTypeInstruction);
  return Promise.resolve({ instructions });
}

//Test for MelonLoader files
function testMelon(files, gameId) {
  //const isMod = files.some(file => (path.basename(file) === MELON_FILE));
  const isFolder = files.some((file) => path.basename(file) === MELON_FOLDER);
  const isDll = files.some((file) => MELON_DLL_FILES.includes(path.basename(file).toLowerCase()));
  let supported = gameId === spec.game.id && isFolder && isDll;

  // Test for a mod installer.
  if (
    supported &&
    files.find(
      (file) =>
        path.basename(file).toLowerCase() === "moduleconfig.xml" &&
        path.basename(path.dirname(file)).toLowerCase() === "fomod",
    )
  ) {
    supported = false;
  }

  return Promise.resolve({
    supported,
    requiredFiles: [],
  });
}

//Install MelonLoader files
function installMelon(files) {
  const MOD_TYPE = MELON_ID;
  const modFile = files.find((file) => path.basename(file) === MELON_FOLDER);
  const idx = modFile.lastIndexOf(path.basename(modFile));
  const rootPath = path.dirname(modFile);
  const rootPrefix = rootPath === "." ? "" : rootPath + path.sep;
  const setModTypeInstruction = { type: "setmodtype", value: MOD_TYPE };

  // Remove directories and anything that isn't in the rootPath.
  const filtered = files.filter((file) => !file.endsWith(path.sep) && file.startsWith(rootPrefix));
  const instructions = filtered.map((file) => {
    return {
      type: "copy",
      source: file,
      destination: path.join(file.substr(idx)),
    };
  });
  instructions.push(setModTypeInstruction);
  return Promise.resolve({ instructions });
}

//Test for Custom Mod Loader files
function testCustomLoader(files, gameId) {
  const isMod = files.some((file) => path.basename(file) === CUSTOMLOADER_FILE);
  let supported = gameId === spec.game.id && isMod;

  // Test for a mod installer.
  if (
    supported &&
    files.find(
      (file) =>
        path.basename(file).toLowerCase() === "moduleconfig.xml" &&
        path.basename(path.dirname(file)).toLowerCase() === "fomod",
    )
  ) {
    supported = false;
  }

  return Promise.resolve({
    supported,
    requiredFiles: [],
  });
}

//Install Custom Mod Loader files
function installCustomLoader(files) {
  const MOD_TYPE = CUSTOMLOADER_ID;
  const modFile = files.find((file) => path.basename(file) === CUSTOMLOADER_FILE);
  const idx = modFile.lastIndexOf(path.basename(modFile));
  const rootPath = path.dirname(modFile);
  const rootPrefix = rootPath === "." ? "" : rootPath + path.sep;
  const setModTypeInstruction = { type: "setmodtype", value: MOD_TYPE };

  // Remove directories and anything that isn't in the rootPath.
  const filtered = files.filter((file) => !file.endsWith(path.sep) && file.startsWith(rootPrefix));
  const instructions = filtered.map((file) => {
    return {
      type: "copy",
      source: file,
      destination: path.join(file.substr(idx)),
    };
  });
  instructions.push(setModTypeInstruction);
  return Promise.resolve({ instructions });
}

if (customLoaderInstaller) {
  //Test for Custom Mod Loader files (installer exe)
  function testCustomLoader(files, gameId) {
    const isMod = files.some((file) => path.basename(file) === CUSTOMLOADER_EXEC);
    let supported = gameId === spec.game.id && isMod;

    // Test for a mod installer.
    if (
      supported &&
      files.find(
        (file) =>
          path.basename(file).toLowerCase() === "moduleconfig.xml" &&
          path.basename(path.dirname(file)).toLowerCase() === "fomod",
      )
    ) {
      supported = false;
    }

    return Promise.resolve({
      supported,
      requiredFiles: [],
    });
  }
  //Install Custom Mod Loader files (installer exe)
  function installCustomLoader(files) {
    const MOD_TYPE = CUSTOMLOADER_ID;
    const modFile = files.find((file) => path.basename(file) === CUSTOMLOADER_EXEC);
    const idx = modFile.lastIndexOf(path.basename(modFile));
    const rootPath = path.dirname(modFile);
    const rootPrefix = rootPath === "." ? "" : rootPath + path.sep;
    const setModTypeInstruction = { type: "setmodtype", value: MOD_TYPE };

    // Remove directories and anything that isn't in the rootPath.
    const filtered = files.filter(
      (file) => !file.endsWith(path.sep) && file.startsWith(rootPrefix),
    );
    const instructions = filtered.map((file) => {
      return {
        type: "copy",
        source: file,
        destination: path.join(CUSTOMLOADER_FOLDER, file.substr(idx)),
      };
    });
    instructions.push(setModTypeInstruction);
    return Promise.resolve({ instructions });
  }
}

//Test for BepinExConfigManager mod files
function testBepCfgMan(files, gameId) {
  const isMod = files.some((file) => path.basename(file).toLowerCase() === BEPCFGMAN_FILE);
  const isFolder = files.some((file) => path.basename(file).toLowerCase() === "plugins");
  let supported = gameId === spec.game.id && isMod && isFolder;

  // Test for a mod installer.
  if (
    supported &&
    files.find(
      (file) =>
        path.basename(file).toLowerCase() === "moduleconfig.xml" &&
        path.basename(path.dirname(file)).toLowerCase() === "fomod",
    )
  ) {
    supported = false;
  }

  return Promise.resolve({
    supported,
    requiredFiles: [],
  });
}

//Install BepinExConfigManager mod files
function installBepCfgMan(files) {
  const MOD_TYPE = BEPCFGMAN_ID;
  const modFile = files.find((file) => path.basename(file).toLowerCase() === "plugins");
  const idx = modFile.lastIndexOf(path.basename(modFile));
  const rootPath = path.dirname(modFile);
  const rootPrefix = rootPath === "." ? "" : rootPath + path.sep;
  const setModTypeInstruction = { type: "setmodtype", value: MOD_TYPE };

  // Remove directories and anything that isn't in the rootPath.
  const filtered = files.filter((file) => !file.endsWith(path.sep) && file.startsWith(rootPrefix));
  const instructions = filtered.map((file) => {
    return {
      type: "copy",
      source: file,
      destination: path.join(file.substr(idx)),
    };
  });
  instructions.push(setModTypeInstruction);
  return Promise.resolve({ instructions });
}

//Test for MelonPreferencesManager mod files
function testMelonPrefMan(files, gameId) {
  const isMod = files.some((file) => path.basename(file).toLowerCase() === MELONPREFMAN_FILE);
  let supported = gameId === spec.game.id && isMod;

  // Test for a mod installer.
  if (
    supported &&
    files.find(
      (file) =>
        path.basename(file).toLowerCase() === "moduleconfig.xml" &&
        path.basename(path.dirname(file)).toLowerCase() === "fomod",
    )
  ) {
    supported = false;
  }

  return Promise.resolve({
    supported,
    requiredFiles: [],
  });
}

//Install MelonPreferencesManager mod files
function installMelonPrefMan(files) {
  const MOD_TYPE = MELONPREFMAN_ID;
  const modFile = files.find((file) => path.basename(file).toLowerCase() === MELONPREFMAN_FILE);
  const idx = modFile.lastIndexOf(path.basename(modFile));
  const rootPath = path.dirname(modFile);
  const rootPrefix = rootPath === "." ? "" : rootPath + path.sep;
  const setModTypeInstruction = { type: "setmodtype", value: MOD_TYPE };

  // Remove directories and anything that isn't in the rootPath.
  const filtered = files.filter((file) => !file.endsWith(path.sep) && file.startsWith(rootPrefix));
  const instructions = filtered.map((file) => {
    return {
      type: "copy",
      source: file,
      destination: path.join(file.substr(idx)),
    };
  });
  instructions.push(setModTypeInstruction);
  return Promise.resolve({ instructions });
}

//Test for Assembly mod files
function testAssembly(files, gameId) {
  const isMod = files.some((file) => ASSEMBLY_FILES.includes(path.basename(file)));
  let supported = gameId === spec.game.id && isMod;

  // Test for a mod installer.
  if (
    supported &&
    files.find(
      (file) =>
        path.basename(file).toLowerCase() === "moduleconfig.xml" &&
        path.basename(path.dirname(file)).toLowerCase() === "fomod",
    )
  ) {
    supported = false;
  }

  return Promise.resolve({
    supported,
    requiredFiles: [],
  });
}

//Install Assembly mod files
function installAssembly(files) {
  const MOD_TYPE = ASSEMBLY_ID;
  const modFile = files.find((file) => ASSEMBLY_FILES.includes(path.basename(file)));
  const idx = modFile.lastIndexOf(path.basename(modFile));
  const rootPath = path.dirname(modFile);
  const rootPrefix = rootPath === "." ? "" : rootPath + path.sep;
  const setModTypeInstruction = { type: "setmodtype", value: MOD_TYPE };

  // Remove directories and anything that isn't in the rootPath.
  const filtered = files.filter((file) => !file.endsWith(path.sep) && file.startsWith(rootPrefix));
  const instructions = filtered.map((file) => {
    return {
      type: "copy",
      source: file,
      destination: path.join(file.substr(idx)),
    };
  });
  instructions.push(setModTypeInstruction);
  return Promise.resolve({ instructions });
}

//Installer test for Root folder files
function testRoot(files, gameId) {
  const isMod = files.some((file) => ROOT_FOLDERS.includes(path.basename(file)));
  let supported = gameId === spec.game.id && isMod;

  // Test for a mod installer.
  if (
    supported &&
    files.find(
      (file) =>
        path.basename(file).toLowerCase() === "moduleconfig.xml" &&
        path.basename(path.dirname(file)).toLowerCase() === "fomod",
    )
  ) {
    supported = false;
  }

  return Promise.resolve({
    supported,
    requiredFiles: [],
  });
}

//Installer install Root folder files
async function installRoot(files, workingDir) {
  const modFile = files.find((file) => ROOT_FOLDERS.includes(path.basename(file)));
  const ROOT_IDX = `${path.basename(modFile)}${path.sep}`;
  const idx = modFile.lastIndexOf(ROOT_IDX);
  const rootPath = path.dirname(modFile);
  const rootPrefix = rootPath === "." ? "" : rootPath + path.sep;
  const setModTypeInstruction = { type: "setmodtype", value: ROOT_ID };

  if (GAME_VERSION === ALT_VERSION || GAME_VERSION === "xbox") {
    try {
      await fsp.stat(path.join(workingDir, modFile));
      if (path.basename(modFile) === DATA_FOLDER_DEFAULT) {
        await fsp.rename(
          path.join(workingDir, modFile),
          path.join(workingDir, rootPath, DATA_FOLDER_ALT),
        );
      }
      const paths = await getAllFiles(workingDir);
      files = [...paths.map((p) => p.replace(`${workingDir}${path.sep}`, ""))];
    } catch (err) {
      log(
        "warn",
        `Failed to rename "${DATA_FOLDER_DEFAULT}" folder to "${DATA_FOLDER_ALT}" for root mod ${workingDir} (or "${DATA_FOLDER_DEFAULT}" folder is not present): ${err}`,
      );
    }
  } //*/

  // Remove directories and anything that isn't in the rootPath.
  const filtered = files.filter((file) => !file.endsWith(path.sep) && file.startsWith(rootPrefix));

  const instructions = filtered.map((file) => {
    return {
      type: "copy",
      source: file,
      destination: path.join(file.substr(idx)),
    };
  });
  instructions.push(setModTypeInstruction);
  return Promise.resolve({ instructions });
}

//Installer Test for assets files
function testAssets(files, gameId) {
  const isMod = files.some((file) => ASSETS_EXTS.includes(path.extname(file).toLowerCase()));
  let supported = gameId === spec.game.id && isMod;

  // Test for a mod installer.
  if (
    supported &&
    files.find(
      (file) =>
        path.basename(file).toLowerCase() === "moduleconfig.xml" &&
        path.basename(path.dirname(file)).toLowerCase() === "fomod",
    )
  ) {
    supported = false;
  }

  return Promise.resolve({
    supported,
    requiredFiles: [],
  });
}

//Installer install assets files
function installAssets(files) {
  const modFile = files.find((file) => ASSETS_EXTS.includes(path.extname(file).toLowerCase()));
  const idx = modFile.lastIndexOf(path.basename(modFile));
  const rootPath = path.dirname(modFile);
  const rootPrefix = rootPath === "." ? "" : rootPath + path.sep;
  const setModTypeInstruction = { type: "setmodtype", value: ASSETS_ID };

  // Remove directories and anything that isn't in the rootPath.
  const filtered = files.filter((file) => !file.endsWith(path.sep) && file.startsWith(rootPrefix));

  const instructions = filtered.map((file) => {
    return {
      type: "copy",
      source: file,
      destination: path.join(file.substr(idx)),
    };
  });
  instructions.push(setModTypeInstruction);
  return Promise.resolve({ instructions });
}

//Installer Test for Texture Replacer textures
function isTextureFile(file) {
  return (
    TEXTURES_EXTS.includes(path.extname(file).toLowerCase()) &&
    path.basename(file).toLowerCase().startsWith(TEXTURES_STRING)
  );
}
function testTextures(files, gameId) {
  const isMod = files.some((file) => isTextureFile(file));
  //an archive with a .dll is a plugin (possibly shipping its own textures) - leave it to the plugin installer
  const isPlugin = files.some((file) => PLUGIN_EXTS.includes(path.extname(file).toLowerCase()));
  let supported = gameId === spec.game.id && isMod && !isPlugin;

  // Test for a mod installer.
  if (
    supported &&
    files.find(
      (file) =>
        path.basename(file).toLowerCase() === "moduleconfig.xml" &&
        path.basename(path.dirname(file)).toLowerCase() === "fomod",
    )
  ) {
    supported = false;
  }

  return Promise.resolve({
    supported,
    requiredFiles: [],
  });
}

//Installer install Texture Replacer textures
function installTextures(files) {
  //anchor on the shallowest texture so textures sorted into subfolders keep them
  const modFile = files
    .filter((file) => isTextureFile(file))
    .sort((a, b) => a.split(path.sep).length - b.split(path.sep).length)[0];
  const idx = modFile.lastIndexOf(path.basename(modFile));
  const rootPath = path.dirname(modFile);
  const rootPrefix = rootPath === "." ? "" : rootPath + path.sep;
  const setModTypeInstruction = { type: "setmodtype", value: TEXTURES_ID };

  // Remove directories and anything that isn't in the rootPath.
  const filtered = files.filter((file) => !file.endsWith(path.sep) && file.startsWith(rootPrefix));

  const instructions = filtered.map((file) => {
    return {
      type: "copy",
      source: file,
      destination: path.join(file.substr(idx)),
    };
  });
  instructions.push(setModTypeInstruction);
  return Promise.resolve({ instructions });
}

//Test for Assembly mod files
function testCustom(files, gameId) {
  const isMod = files.some((file) => CUSTOM_EXTS.includes(path.extname(file).toLowerCase()));
  const isString = files.some((file) => path.basename(file).toLowerCase().includes(CUSTOM_STRING));
  let supported = gameId === spec.game.id && isMod && isString;

  // Test for a mod installer.
  if (
    supported &&
    files.find(
      (file) =>
        path.basename(file).toLowerCase() === "moduleconfig.xml" &&
        path.basename(path.dirname(file)).toLowerCase() === "fomod",
    )
  ) {
    supported = false;
  }

  return Promise.resolve({
    supported,
    requiredFiles: [],
  });
}

//Install Assembly mod files
function installCustom(files) {
  const MOD_TYPE = CUSTOM_ID;
  const setModTypeInstruction = { type: "setmodtype", value: MOD_TYPE };
  const modFile = files.find((file) => CUSTOM_EXTS.includes(path.extname(file).toLowerCase()));
  /*let modFile = files.find(file => (path.basename(file) === CUSTOM_FOLDER)); //check for folder and use to index if it's there.
  let folder  = '.';
  if (modFile === undefined) {
    modFile = files.find(file => (CUSTOM_EXTS.includes(path.extname(file).toLowerCase())));
    folder =  CUSTOM_FOLDER;
  } //*/
  const idx = modFile.lastIndexOf(path.basename(modFile));
  const rootPath = path.dirname(modFile);
  const rootPrefix = rootPath === "." ? "" : rootPath + path.sep;

  // Remove directories and anything that isn't in the rootPath.
  const filtered = files.filter((file) => !file.endsWith(path.sep) && file.startsWith(rootPrefix));
  const instructions = filtered.map((file) => {
    return {
      type: "copy",
      source: file,
      destination: file.substr(idx),
      //destination: path.join(folder, file.substr(idx)),
    };
  });
  instructions.push(setModTypeInstruction);
  return Promise.resolve({ instructions });
}

//Installer Test for plugin files
function testPlugin(files, gameId) {
  const isMod = files.some((file) => PLUGIN_EXTS.includes(path.extname(file).toLowerCase()));
  let supported = gameId === spec.game.id && isMod;

  // Test for a mod installer.
  if (
    supported &&
    files.find(
      (file) =>
        path.basename(file).toLowerCase() === "moduleconfig.xml" &&
        path.basename(path.dirname(file)).toLowerCase() === "fomod",
    )
  ) {
    supported = false;
  }

  return Promise.resolve({
    supported,
    requiredFiles: [],
  });
}

//Folder name to wrap a loose plugin in. The dll's own subfolder if it has one, otherwise the dll's
//base name. Sanitised for the filesystem and for MelonLoader, which hides folders that start with
//~ or . and reassigns the scan type for a folder literally named Mods/Plugins/UserLibs.
function pluginFolderName(modFile, rootPath, workingDir) {
  const raw =
    rootPath === "." ? path.basename(modFile, path.extname(modFile)) : path.basename(rootPath);
  let name = raw.replace(/[<>:"/\\|?*]/g, "_").trim();
  if (/^[~.]/.test(name) || /^(broken|retired|disabled|mods|plugins|userlibs)$/i.test(name)) {
    name = `${GAME_ID}-${name}`;
  }
  if (name === "") {
    name = path.basename(workingDir).replace(/(\.installing)*(\.zip)*(\.rar)*(\.7z)*/gi, "");
  }
  return name;
}

//A wrapped MelonLoader mod does not load without a manifest.json in its folder. MelonLoader only
//checks that the file exists, but write a valid one so a MelonLoader build that parses it is not
//handed garbage. Never emitted when the archive already ships its own manifest.
function melonManifest(name) {
  return JSON.stringify(
    {
      name,
      version_number: "1.0.0",
      description: `${name} (installed by Vortex)`,
      dependencies: [],
    },
    null,
    2,
  );
}

//Installer install plugin files
async function installPlugin(api, gameSpec, files, workingDir) {
  const modFile = files.find((file) => PLUGIN_EXTS.includes(path.extname(file).toLowerCase()));
  let idx = modFile.lastIndexOf(path.basename(modFile));
  let rootPath = path.dirname(modFile);
  let setModTypeInstruction = {};
  const MOD_NAME = path
    .basename(workingDir)
    .replace(/(\.installing)*(\.zip)*(\.rar)*(\.7z)*/gi, "");

  // logic to parse dll files to determine if they are Custom/Melon/BepInEx plugins
  let isBepinex = false;
  let isBepinexPatcher = false;
  let isMelon = false;
  let isMelonPlugin = false;
  let isCustom = false;
  let unknown = false;
  bepinexInstalled = isBepinexInstalled(api, gameSpec);
  melonInstalled = isMelonInstalled(api, gameSpec);
  if (hasCustomLoader) {
    customInstalled = isCustomInstalled(api, gameSpec);
  }

  // STEP 1 - Detect plugin types by reading DLL contents //////////////////////////////////////////

  await Promise.all(
    files.map(async (file) => {
      if (PLUGIN_EXTS.includes(path.extname(file).toLowerCase())) {
        try {
          const content = await fsp.readFile(path.join(workingDir, file), "utf8");
          if (hasCustomLoader && content.includes(CUSTOM_PLUGIN_STRING)) {
            isCustom = true;
          } else if (content.includes(BEP_STRING)) {
            isBepinex = true;
            if (content.includes(BEP_PATCHER_STRING)) {
              isBepinexPatcher = true; //any patcher makes it a patcher archive, whatever order the dlls are read in
            }
          } else if (content.includes(MEL_STRING)) {
            isMelon = true;
            if (content.includes(MEL_PLUGIN_STRING)) {
              isMelonPlugin = true; //any plugin makes it a plugin archive, whatever order the dlls are read in
            }
          } else {
            unknown = true;
          }
        } catch (err) {
          api.showErrorNotification(
            `Failed to read plugin file "${file}" to determine which mod loader it requires. Plugin is likely corrupted.`,
            err,
            { allowReport: false },
          );
        }
      }
    }),
  );

  // STEP 2 - CANCEL/WARN INSTALL CONDITIONS //////////////////////////////////////////

  if (hasCustomLoader) {
    if (isCustom && (bepinexInstalled || melonInstalled)) {
      await api.showDialog(
        "error",
        "Wrong Mod Loader",
        {
          bbcode: api.translate(
            `Vortex has detected that the ${MOD_NAME} archive has ${CUSTOMLOADER_NAME} plugins, but you have installed BepInEx or MelonLoader.[br][/br][br][/br]` +
              `The installation will be cancelled to avoid issues.[br][/br][br][/br]` +
              `${preventPluginInstall ? `The installation will be cancelled to avoid issues.[br][/br][br][/br]` : `The mod will not be loaded unless the correct mod loader is installed.[br][/br][br][/br]`}` +
              `Check the mod's page to see if there is a ${CUSTOMLOADER_NAME} version of the mod, or change your mod loader to MelonLoader.[br][/br][br][/br]`,
          ),
          options: { order: ["bbcode"], wrap: true },
        },
        [{ label: "Ok" }],
      );
      if (preventPluginInstall) {
        throw new VortexError("User canceled", { kind: "user-canceled", skipped: false });
      }
    }
    if ((isBepinex || isMelon) && customInstalled) {
      await api.showDialog(
        "error",
        "Wrong Mod Loader",
        {
          bbcode: api.translate(
            `Vortex has detected that the ${MOD_NAME} archive has BepInEx/MelonLoader plugins, but you have installed ${CUSTOMLOADER_NAME}.[br][/br][br][/br]` +
              `The installation will be cancelled to avoid issues.[br][/br][br][/br]` +
              `Check the mod's page to see if there is a ${CUSTOMLOADER_NAME} version of the mod, or change your mod loader to BepInEx/MelonLoader.[br][/br][br][/br]`,
          ),
          options: { order: ["bbcode"], wrap: true },
        },
        [{ label: "Ok" }],
      );
      if (preventPluginInstall) {
        throw new VortexError("User canceled", { kind: "user-canceled", skipped: false });
      }
    }
  }
  // If both BepInEx and MelonLoader plugins are detected, cancel install
  if (isBepinex && isMelon) {
    await api.showDialog(
      "error",
      "Mixed Mod Detected",
      {
        bbcode: api.translate(
          `Vortex has detected that the ${MOD_NAME} archive has both BepInEx and MelonLoader plugins in the same archive.[br][/br][br][/br]` +
            `Mixed mods are not supported by the game extension and the mod author will need to repackage their mod.[br][/br][br][/br]` +
            `You can manually extract the correct plugin from the archive and install it to Vortex.[br][/br][br][/br]`,
        ),
        options: { order: ["bbcode"], wrap: true },
      },
      [{ label: "Ok" }],
    );
    if (preventPluginInstall) {
      throw new VortexError("User canceled", { kind: "user-canceled", skipped: false });
    }
  }
  //if BepInEx plugin is installed while using MelonLoader, cancel install
  if (isBepinex && melonInstalled) {
    await api.showDialog(
      "error",
      "Wrong Mod Loader",
      {
        bbcode: api.translate(
          `Vortex has detected that the ${MOD_NAME} archive has BepInEx plugins, but you have installed MelonLoader.[br][/br][br][/br]` +
            `The installation will be cancelled to avoid issues.[br][/br][br][/br]` +
            `Check the mod's page to see if there is a MelonLoader version of the mod, or change your mod loader to BepInEx.[br][/br][br][/br]`,
        ),
        options: { order: ["bbcode"], wrap: true },
      },
      [{ label: "Ok" }],
    );
    if (preventPluginInstall) {
      throw new VortexError("User canceled", { kind: "user-canceled", skipped: false });
    }
  }
  //if MelonLoader plugin is installed while using BepInEx, cancel install
  if (isMelon && bepinexInstalled) {
    await api.showDialog(
      "error",
      "Wrong Mod Loader",
      {
        bbcode: api.translate(
          `Vortex has detected that the ${MOD_NAME} archive has MelonLoader plugins, but you have installed BepInEx.[br][/br][br][/br]` +
            `The installation will be cancelled to avoid issues.[br][/br][br][/br]` +
            `Check the mod's page to see if there is a BepInEx version of the mod, or change your mod loader to MelonLoader.[br][/br][br][/br]`,
        ),
        options: { order: ["bbcode"], wrap: true },
      },
      [{ label: "Ok" }],
    );
    if (preventPluginInstall) {
      throw new VortexError("User canceled", { kind: "user-canceled", skipped: false });
    }
  }

  // STEP 3 - INSTALL THE PLUGINS //////////////////////////////////////////

  // Install method that attempts to index on folders, then dll files
  if (hasCustomLoader) {
    if (isCustom) {
      setModTypeInstruction = { type: "setmodtype", value: CUSTOMLOADER_MOD_ID };
      const folder = files.find((file) =>
        CUSTOMLOADER_MOD_FOLDERS.includes(path.basename(file).toLowerCase()),
      );
      if (folder !== undefined) {
        idx = folder.lastIndexOf(`${path.basename(folder)}${path.sep}`);
        rootPath = path.dirname(folder);
      } else {
        setModTypeInstruction = { type: "setmodtype", value: CUSTOMLOADER_PLUGIN_ID };
      }
    }
  }

  if (isBepinex && !isBepinexPatcher) {
    setModTypeInstruction = { type: "setmodtype", value: BEPINEX_MOD_ID };
    const folder = files.find((file) =>
      BEPINEX_MOD_FOLDERS.includes(path.basename(file).toLowerCase()),
    );
    if (folder !== undefined) {
      idx = folder.lastIndexOf(`${path.basename(folder)}${path.sep}`);
      rootPath = path.dirname(folder);
    } else {
      setModTypeInstruction = { type: "setmodtype", value: BEPINEX_PLUGINS_ID };
    }
  }

  if (isBepinex && isBepinexPatcher) {
    setModTypeInstruction = { type: "setmodtype", value: BEPINEX_MOD_ID };
    const folder = files.find((file) =>
      BEPINEX_MOD_FOLDERS.includes(path.basename(file).toLowerCase()),
    );
    if (folder !== undefined) {
      idx = folder.lastIndexOf(`${path.basename(folder)}${path.sep}`);
      rootPath = path.dirname(folder);
    } else {
      setModTypeInstruction = { type: "setmodtype", value: BEPINEX_PATCHERS_ID };
    }
  }

  if (isMelon && !isMelonPlugin) {
    setModTypeInstruction = { type: "setmodtype", value: MELON_MOD_ID };
    const folder = files.find((file) =>
      MELON_MOD_FOLDERS.includes(path.basename(file).toLowerCase()),
    );
    if (folder !== undefined) {
      idx = folder.lastIndexOf(`${path.basename(folder)}${path.sep}`);
      rootPath = path.dirname(folder);
    } else {
      setModTypeInstruction = { type: "setmodtype", value: MELON_MODS_ID };
    }
  }

  if (isMelon && isMelonPlugin) {
    setModTypeInstruction = { type: "setmodtype", value: MELON_MOD_ID };
    const folder = files.find((file) =>
      MELON_MOD_FOLDERS.includes(path.basename(file).toLowerCase()),
    );
    if (folder !== undefined) {
      idx = folder.lastIndexOf(`${path.basename(folder)}${path.sep}`);
      rootPath = path.dirname(folder);
    } else {
      setModTypeInstruction = { type: "setmodtype", value: MELON_PLUGINS_ID };
    }
  } //*/

  if (unknown) {
    //warn user - installs to default location (root)
    unknownDllNotify(api, workingDir);
  } //*/

  /* NORMAL INSTALL - Assign mod types
  if (isBepinex && !isBepinexPatcher) {
    setModTypeInstruction = { type: 'setmodtype', value: BEPINEX_PLUGINS_ID };
  }
  if (isBepinex && isBepinexPatcher) {
    setModTypeInstruction = { type: 'setmodtype', value: BEPINEX_PATCHERS_ID };
  }
  if (isMelon && !isMelonPlugin) {
    setModTypeInstruction = { type: 'setmodtype', value: MELON_MODS_ID };
  }
  if (isMelon && isMelonPlugin) {
    setModTypeInstruction = { type: 'setmodtype', value: MELON_PLUGINS_ID };
  } //*/

  // Wrap a loose plugin (a BepInEx plugin/patcher or MelonLoader Mod/Plugin with no loader folder
  // of its own in the archive) in a per-mod folder, so secondary files - READMEs, icons, same-named
  // dependency DLLs - from two different mods cannot overwrite each other in the loader folder. An
  // archive that already carries plugins/ patchers/ mods/ is left exactly as-is.
  const wrapTypes = [BEPINEX_PLUGINS_ID, BEPINEX_PATCHERS_ID, MELON_MODS_ID, MELON_PLUGINS_ID];
  let wrapFolder = "";
  if (wrapTypes.includes(setModTypeInstruction.value)) {
    wrapFolder = pluginFolderName(modFile, rootPath, workingDir);
  }
  const melonWrap =
    wrapFolder !== "" &&
    (setModTypeInstruction.value === MELON_MODS_ID ||
      setModTypeInstruction.value === MELON_PLUGINS_ID);
  const hasManifest = files.some((file) => path.basename(file).toLowerCase() === "manifest.json");

  // Remove directories and anything that isn't in the rootPath. An unwrapped install also drops
  // archive-root package metadata - it would land in the shared loader folder, where every such
  // mod collides on the same two files. A wrapped plugin keeps it in its own folder.
  const rootPrefix = rootPath === "." ? "" : rootPath + path.sep;
  const filtered = files.filter(
    (file) =>
      !file.endsWith(path.sep) &&
      file.startsWith(rootPrefix) &&
      !(
        wrapFolder === "" &&
        path.dirname(file.substr(idx)) === "." &&
        PACKAGE_META_FILES.includes(path.basename(file).toLowerCase())
      ),
  );
  const instructions = filtered.map((file) => {
    const relPath = file.substr(idx);
    return {
      type: "copy",
      source: file,
      destination: wrapFolder ? path.join(wrapFolder, relPath) : path.join(relPath),
    };
  });
  // a wrapped MelonLoader mod is skipped silently unless its folder holds a manifest.json
  if (melonWrap && !hasManifest) {
    instructions.push({
      type: "generatefile",
      data: melonManifest(wrapFolder),
      destination: path.join(wrapFolder, "manifest.json"),
    });
  }
  instructions.push(setModTypeInstruction);
  return Promise.resolve({ instructions });
}

function unknownDllNotify(api, modName) {
  const state = api.getState();
  STAGING_FOLDER = selectors.installPathForGame(state, spec.game.id);
  modName = path.basename(modName, ".installing");
  const id = modName.replace(/[^a-zA-Z0-9\s]*( )*/gi, "").slice(0, 20);
  const NOTIF_ID = `${GAME_ID}-${id}-fallback`;
  const MESSAGE = "Unknown DLL File in mod: " + modName;
  api.sendNotification({
    id: NOTIF_ID,
    type: "info",
    message: MESSAGE,
    allowSuppress: true,
    actions: [
      {
        title: "More",
        action: (dismiss) => {
          api.showDialog(
            "question",
            MESSAGE,
            {
              text:
                `The mod you just installed contains dll files that don't appear to use any know mod loader for this game.\n` +
                `Please check the mod page description to determine if the mod was installed correctly.\n` +
                `\n` +
                `If you think that Vortex should be capable to install this mod to a specific folder, please contact the extension developer for support at the link below.\n` +
                `\n` +
                `Mod Name: ${modName}.\n` +
                `\n`,
            },
            [
              { label: "Continue", action: () => dismiss() },
              {
                label: "Contact Ext. Developer",
                action: () => {
                  try {
                    window.api.shell.openUrl(`${EXTENSION_URL}?tab=posts`);
                  } catch (err) {
                    api.showErrorNotification("Failed to open the URL", err, {
                      allowReport: false,
                    });
                  }
                  dismiss();
                },
              }, //*/
              //*
              {
                label: `Open Mod Page + Staging Folder`,
                action: () => {
                  try {
                    window.api.shell.openFile(path.join(STAGING_FOLDER, modName));
                  } catch (err) {
                    api.showErrorNotification("Failed to open the file or folder", err, {
                      allowReport: false,
                    });
                  }
                  const mods = api.store.getState()?.persistent?.mods?.[spec.game.id] ?? {};
                  const modMatch = Object.values(mods).find(
                    (mod) => mod.installationPath === modName,
                  );
                  log("warn", `Found ${modMatch?.id} for ${modName}`);
                  let PAGE = ``;
                  if (modMatch) {
                    const MOD_ID = modMatch.attributes.modId;
                    if (MOD_ID !== undefined) {
                      PAGE = `${MOD_ID}?tab=description`;
                    }
                  }
                  const MOD_PAGE_URL = `https://www.nexusmods.com/${GAME_ID}/mods/${PAGE}`;
                  try {
                    window.api.shell.openUrl(MOD_PAGE_URL);
                  } catch (err) {
                    api.showErrorNotification("Failed to open the URL", err, {
                      allowReport: false,
                    });
                  }
                  dismiss();
                },
              }, //*/
            ],
          );
        },
      },
    ],
  });
}

//Fallback installer to root folder
function testFallback(files, gameId) {
  let supported = gameId === spec.game.id;

  // Test for a mod installer.
  if (
    supported &&
    files.find(
      (file) =>
        path.basename(file).toLowerCase() === "moduleconfig.xml" &&
        path.basename(path.dirname(file)).toLowerCase() === "fomod",
    )
  ) {
    supported = false;
  }

  return Promise.resolve({
    supported,
    requiredFiles: [],
  });
}

//Fallback installer to root folder
function installFallback(api, files, destinationPath) {
  fallbackInstallerNotify(api, destinationPath);

  const filtered = files.filter((file) => !file.endsWith(path.sep));
  const instructions = filtered.map((file) => {
    return {
      type: "copy",
      source: file,
      destination: file,
    };
  });
  return Promise.resolve({ instructions });
}

function fallbackInstallerNotify(api, modName) {
  const state = api.getState();
  STAGING_FOLDER = selectors.installPathForGame(state, spec.game.id);
  modName = path.basename(modName, ".installing");
  const id = modName.replace(/[^a-zA-Z0-9\s]*( )*/gi, "").slice(0, 20);
  const NOTIF_ID = `${GAME_ID}-${id}-fallback`;
  const MESSAGE = "Fallback installer reached for " + modName;
  api.sendNotification({
    id: NOTIF_ID,
    type: "info",
    message: MESSAGE,
    allowSuppress: true,
    actions: [
      {
        title: "More",
        action: (dismiss) => {
          api.showDialog(
            "question",
            MESSAGE,
            {
              text:
                `The mod you just installed reached the fallback installer. This means Vortex could not determine where to place these mod files.\n` +
                `Please check the mod page description and review the files in the mod staging folder to determine if manual file manipulation is required.\n` +
                `\n` +
                `If you think that Vortex should be capable to install this mod to a specific folder, please contact the extension developer for support at the link below.\n` +
                `\n` +
                `Mod Name: ${modName}.\n` +
                `\n`,
            },
            [
              { label: "Continue", action: () => dismiss() },
              {
                label: "Contact Ext. Developer",
                action: () => {
                  try {
                    window.api.shell.openUrl(`${EXTENSION_URL}?tab=posts`);
                  } catch (err) {
                    api.showErrorNotification("Failed to open the URL", err, {
                      allowReport: false,
                    });
                  }
                  dismiss();
                },
              }, //*/
              //*
              {
                label: `Open Mod Page + Staging Folder`,
                action: () => {
                  try {
                    window.api.shell.openFile(path.join(STAGING_FOLDER, modName));
                  } catch (err) {
                    api.showErrorNotification("Failed to open the file or folder", err, {
                      allowReport: false,
                    });
                  }
                  const mods = api.store.getState()?.persistent?.mods?.[spec.game.id] ?? {};
                  const modMatch = Object.values(mods).find(
                    (mod) => mod.installationPath === modName,
                  );
                  log("warn", `Found ${modMatch?.id} for ${modName}`);
                  let PAGE = ``;
                  if (modMatch) {
                    const MOD_ID = modMatch.attributes.modId;
                    if (MOD_ID !== undefined) {
                      PAGE = `${MOD_ID}?tab=description`;
                    }
                  }
                  const MOD_PAGE_URL = `https://www.nexusmods.com/${GAME_ID}/mods/${PAGE}`;
                  try {
                    window.api.shell.openUrl(MOD_PAGE_URL);
                  } catch (err) {
                    api.showErrorNotification("Failed to open the URL", err, {
                      allowReport: false,
                    });
                  }
                  dismiss();
                },
              }, //*/
            ],
          );
        },
      },
    ],
  });
}

//Installer Test for save files
function testSave(files, gameId) {
  const isFile = files.some((file) => SAVE_FILES.includes(path.basename(file).toLowerCase()));
  const isExt = files.some((file) => SAVE_EXTS.includes(path.extname(file).toLowerCase()));
  let supported = gameId === spec.game.id && (isFile || isExt);

  // Test for a mod installer.
  if (
    supported &&
    files.find(
      (file) =>
        path.basename(file).toLowerCase() === "moduleconfig.xml" &&
        path.basename(path.dirname(file)).toLowerCase() === "fomod",
    )
  ) {
    supported = false;
  }

  return Promise.resolve({
    supported,
    requiredFiles: [],
  });
}

//Installer install save files
function installSave(files) {
  let modFile = files.find((file) => SAVE_FILES.includes(path.basename(file).toLowerCase()));
  if (modFile === undefined) {
    modFile = files.find((file) => SAVE_EXTS.includes(path.extname(file).toLowerCase()));
  }
  const idx = modFile.lastIndexOf(path.basename(modFile));
  const rootPath = path.dirname(modFile);
  const rootPrefix = rootPath === "." ? "" : rootPath + path.sep;
  const setModTypeInstruction = { type: "setmodtype", value: SAVE_ID };

  // Remove directories and anything that isn't in the rootPath.
  const filtered = files.filter((file) => !file.endsWith(path.sep) && file.startsWith(rootPrefix));

  const instructions = filtered.map((file) => {
    return {
      type: "copy",
      source: file,
      destination: path.join(file.substr(idx)),
    };
  });
  instructions.push(setModTypeInstruction);
  return Promise.resolve({ instructions });
}

// MAIN FUNCTIONS ///////////////////////////////////////////////////////////////

async function relaunchExt(api) {
  return api
    .showDialog(
      "info",
      "Restart Required",
      {
        text:
          "\n" +
          "The extension requires a restart to complete the Mod Loader setup.\n" +
          "\n" +
          "The extension will purge mods and then exit - please re-activate the game via the Games page or Dashboard page.\n" +
          "\n" +
          'IMPORTANT: You may see an External Changes dialogue. Select "Revert change (use staging file)".\n' +
          "\n",
      },
      [{ label: "Restart Extension" }],
    )
    .then(async () => {
      try {
        await purge(api);
        const batched = [
          actions.setDeploymentNecessary(GAME_ID, true),
          actions.setNextProfile(undefined),
        ];
        util.batchDispatch(api.store, batched);
      } catch (err) {
        api.showErrorNotification("Failed to set up Mod Loader", err, { allowReport: false });
      }
    });
}

//Function to choose mod loader
async function chooseModLoader(api, gameSpec) {
  if (!loaderChoice) {
    if (recommendedLoader === "bep") {
      if (bepinexFromNexus) {
        await downloadBepinexNexus(api, gameSpec);
      } else {
        await downloadBepinex(api, gameSpec);
      }
    } else {
      if (melonFromNexus) {
        await downloadMelonNexus(api, gameSpec);
      } else {
        await downloadMelon(api, gameSpec, true);
      }
    }
  } else {
    const CUSTOM_LABEL = `${CUSTOMLOADER_NAME} (Recommended)`;
    let BEP_LABEL = `BepInEx`;
    if (recommendedLoader === "bep") {
      BEP_LABEL = `${BEPINEX_NAME} (Recommended)`;
    }
    let MEL_LABEL = `MelonLoader`;
    if (recommendedLoader === "mel") {
      MEL_LABEL = `${MELON_NAME} (Recommended)`;
    }
    const t = api.translate;
    let choices = [{ label: t(BEP_LABEL) }, { label: t(MEL_LABEL) }];
    if (hasCustomLoader) {
      choices = [{ label: t(CUSTOM_LABEL) }, { label: t(BEP_LABEL) }, { label: t(MEL_LABEL) }];
    }
    const replace = {
      game: gameSpec.game.name,
      bl: "[br][/br][br][/br]",
    };
    return api
      .showDialog(
        "info",
        "Mod Loader Selection",
        {
          bbcode: t(
            "You must choose a mod loader to install mods.{{bl}}" +
              "Only one mod loader can be installed at a time.{{bl}}" +
              "Make your choice based on which mods you would like to install and which loader they support.{{bl}}" +
              "You can change which mod loader you have installed by Uninstalling the current one from Vortex, which will bring up this dialog again.{{bl}}" +
              "Which mod loader would you like to use for {{game}}?",
            { replace },
          ),
        },
        choices,
      )
      .then(async (result) => {
        if (result === undefined) {
          return;
        }
        if (hasCustomLoader && result.action === CUSTOM_LABEL) {
          await downloadCustom(api, gameSpec);
        }
        if (result.action === BEP_LABEL) {
          if (bepinexFromNexus) {
            await downloadBepinexNexus(api, gameSpec);
          } else {
            await downloadBepinex(api, gameSpec);
          }
        } else if (result.action === MEL_LABEL) {
          if (melonFromNexus) {
            await downloadMelonNexus(api, gameSpec);
          } else {
            await downloadMelon(api, gameSpec, true);
          }
        }
        if (hasCustomMods || loaderSwitchRestart) {
          //Run this if need to change a modType path based on the mod loader installed
          await deploy(api);
          relaunchExt(api);
        }
      }); //*/
  }
}

//Deconflict mod loaders
async function deconflictModLoaders(api, gameSpec) {
  const CUSTOM_LABEL = `${CUSTOMLOADER_NAME} (Recommended)`;
  const BEP_LABEL = `BepInEx`;
  const MEL_LABEL = `MelonLoader`;
  bepinexInstalled = isBepinexInstalled(api, gameSpec);
  melonInstalled = isMelonInstalled(api, gameSpec);
  if (hasCustomLoader) {
    customInstalled = isCustomInstalled(api, gameSpec);
  }
  const t = api.translate;
  let choices = [{ label: t(BEP_LABEL) }, { label: t(MEL_LABEL) }];
  if (hasCustomLoader) {
    choices = [{ label: t(CUSTOM_LABEL) }, { label: t(BEP_LABEL) }, { label: t(MEL_LABEL) }];
  }
  const replace = {
    game: gameSpec.game.name,
    bl: "[br][/br][br][/br]",
  };
  return api
    .showDialog(
      "info",
      "Mod Loader Conflict",
      {
        bbcode: t(
          "You have more than one mod loader installed.{{bl}}" +
            "This will cause the game to crash at launch. Only one mod loader can be installed at a time.{{bl}}" +
            "You must choose which mod loader you would like to use for {{game}}.",
          { replace },
        ),
      },
      choices,
    )
    .then(async (result) => {
      if (result === undefined) {
        return;
      }
      if (hasCustomLoader && result.action === CUSTOM_LABEL) {
        if (melonInstalled) {
          await removeMelon(api, gameSpec);
        }
        if (bepinexInstalled) {
          await removeBepinex(api, gameSpec);
        }
      }
      if (result.action === BEP_LABEL) {
        if (melonInstalled) {
          await removeMelon(api, gameSpec);
        }
        if (hasCustomLoader && customInstalled) {
          await removeCustom(api, gameSpec);
        }
      } else if (result.action === MEL_LABEL) {
        if (bepinexInstalled) {
          await removeBepinex(api, gameSpec);
        }
        if (hasCustomLoader && customInstalled) {
          await removeCustom(api, gameSpec);
        }
      }
      if (hasCustomMods || loaderSwitchRestart) {
        //Run this if need to change a modType path based on the mod loader installed
        await deploy(api);
        relaunchExt(api);
      }
    });
}
async function removeBepinex(api, gameSpec) {
  const state = api.getState();
  const mods = state.persistent.mods[gameSpec.game.id] || {};
  const mod = Object.keys(mods).find((id) => mods[id]?.type === BEPINEX_ID);
  const modId = mods[mod].id;
  log("warn", `Found BepInEx mod to remove for deconfliction: ${modId}`);
  try {
    await util.removeMods(api, gameSpec.game.id, [modId]);
  } catch (err) {
    api.showErrorNotification("Failed to remove BepInEx", err, { allowReport: false });
  }
}
async function removeMelon(api, gameSpec) {
  const state = api.getState();
  const mods = state.persistent.mods[gameSpec.game.id] || {};
  const mod = Object.keys(mods).find((id) => mods[id]?.type === MELON_ID);
  const modId = mods[mod].id;
  log("warn", `Found MelonLoader mod to remove for deconfliction: ${modId}`);
  try {
    await util.removeMods(api, gameSpec.game.id, [modId]);
  } catch (err) {
    api.showErrorNotification("Failed to remove MelonLoader", err, { allowReport: false });
  }
}
async function removeCustom(api, gameSpec) {
  const state = api.getState();
  const mods = state.persistent.mods[gameSpec.game.id] || {};
  const mod = Object.keys(mods).find((id) => mods[id]?.type === CUSTOMLOADER_ID);
  const modId = mods[mod].id;
  log("warn", `Found ${CUSTOMLOADER_NAME} mod to remove for deconfliction: ${modId}`);
  try {
    await util.removeMods(api, gameSpec.game.id, [modId]);
    if (customLoaderInstaller) {
      //remove files from installer here if there are any
      await removeCustomFiles(api, gameSpec);
    }
  } catch (err) {
    api.showErrorNotification(`Failed to remove ${CUSTOMLOADER_NAME}`, err, { allowReport: false });
  }
}
async function removeCustomFiles(api, gameSpec) {
  //run on purge too
  GAME_PATH = getDiscoveryPath(api);
  let files = CUSTOMLOADER_FILES_ARRAY;
  log(
    "warn",
    `Found ${CUSTOMLOADER_NAME} files to remove for deconfliction/purge: [${files.join(", ")}]`,
  );
  await deleteFiles(GAME_PATH, files);
}
async function deleteFiles(gamePath, relPaths) {
  for (let index = 0; index < relPaths.length; index++) {
    try {
      await vfs.unlinkAsync(path.join(gamePath, relPaths[index]));
    } catch (err) {
      log("warn", `Failed to remove ${path.join(gamePath, relPaths[index])}: ${err}`);
    }
  }
}

async function readVersionFile(gamePath) {
  //per-game override: text file (usually Version.info) that already carries the real game version
  const versionFilePath = path.join(gamePath, VERSION_FILE_PATH);
  try {
    const data = await fsp.readFile(versionFilePath, { encoding: "utf8" });
    const segments = data.split(VER_SPLIT); //space is usually the split for Version.info files
    return segments[VER_IDX];
  } catch (err) {
    log("warn", `Could not read ${VERSION_FILE} file to get game version: ${err}`);
    return undefined;
  }
}

async function getExeProductVersion(filePath) {
  const exeVersion = require("exe-version");
  return exeVersion.getProductVersion(filePath);
}

function findSteamAppsDir(gamePath) {
  //walk up from gamePath to the ancestor dir whose parent is 'steamapps' and whose name is 'common'
  let dir = gamePath;
  for (;;) {
    const parent = path.dirname(dir);
    if (parent === dir) return undefined; //reached filesystem root
    if (
      path.basename(parent).toLowerCase() === "common" &&
      path.basename(path.dirname(parent)).toLowerCase() === "steamapps"
    ) {
      return path.dirname(parent);
    }
    dir = parent;
  }
}

async function resolveSteamBuildVersion(gamePath) {
  const steamAppsDir = findSteamAppsDir(gamePath);
  if (!steamAppsDir) return undefined;
  for (const appId of [STEAMAPP_ID, STEAMAPP_ID_DEMO]) {
    if (!appId || appId === "XXX") continue;
    try {
      const contents = await fsp.readFile(
        path.join(steamAppsDir, `appmanifest_${appId}.acf`),
        "utf8",
      );
      const match = contents.match(/"buildid"\s+"(\d+)"/);
      if (match) return match[1];
    } catch {
      //manifest for this appId not present here, try next
    }
  }
  return undefined;
}

async function resolveEpicBuildVersion(gamePath) {
  if (!EPICAPP_ID || EPICAPP_ID === "XXX") return undefined;
  let dataPath;
  try {
    dataPath = winapi.RegGetValue(
      "HKEY_LOCAL_MACHINE",
      "SOFTWARE\\WOW6432Node\\Epic Games\\EpicGamesLauncher",
      "AppDataPath",
    ).value;
  } catch {
    dataPath = path.join(
      process.env.ProgramData || process.env.ALLUSERSPROFILE,
      "Epic",
      "EpicGamesLauncher",
      "Data",
    );
  }
  const normalizedGamePath = path.normalize(gamePath).toLowerCase();
  try {
    const manifestsDir = path.join(dataPath, "Manifests");
    const entries = await fsp.readdir(manifestsDir);
    for (const entry of entries) {
      if (!entry.toLowerCase().endsWith(".item")) continue;
      try {
        const data = JSON.parse(await fsp.readFile(path.join(manifestsDir, entry), "utf8"));
        const matches =
          data.AppName === EPICAPP_ID ||
          path.normalize(data.InstallLocation || "").toLowerCase() === normalizedGamePath;
        if (matches && data.AppVersionString) return data.AppVersionString;
      } catch {
        //unreadable/invalid manifest, skip it
      }
    }
  } catch (err) {
    log("warn", `Could not read Epic manifests for ${GAME_ID}: ${err}`);
  }
  return undefined;
}

async function resolveGogVersion(gamePath) {
  if (!GOGAPP_ID || GOGAPP_ID === "XXX") return undefined;
  try {
    const regKey = `SOFTWARE\\WOW6432Node\\GOG.com\\Games\\${GOGAPP_ID}`;
    const regPath = winapi.RegGetValue("HKEY_LOCAL_MACHINE", regKey, "path").value;
    if (path.normalize(regPath).toLowerCase() !== path.normalize(gamePath).toLowerCase()) {
      return undefined;
    }
    return winapi.RegGetValue("HKEY_LOCAL_MACHINE", regKey, "ver").value;
  } catch {
    //RegGetValue throws (never returns null) when the key/value is missing
    return undefined;
  }
}

async function resolveStoreVersion(gamePath) {
  const steamVersion = await resolveSteamBuildVersion(gamePath);
  if (steamVersion !== undefined) return steamVersion;
  const epicVersion = await resolveEpicBuildVersion(gamePath);
  if (epicVersion !== undefined) return epicVersion;
  return resolveGogVersion(gamePath);
}

let VERSION_HASH_CACHE = {}; //cacheKey (MD5 of sorted mtimes) -> hash string; paid once per build, not per mod-installed health check

async function resolveHashVersion(gamePath) {
  const hashFiles = ASSEMBLY_FILES.map((file) => path.join(ASSEMBLY_PATH, file)); //Unity game code (IL2CPP GameAssembly.dll or Mono Assembly-CSharp.dll), never the exe stub
  try {
    const mtimes = [];
    for (const relFile of hashFiles) {
      mtimes.push((await fsp.stat(path.join(gamePath, relFile))).mtimeMs);
    }
    mtimes.sort((a, b) => a - b);
    const cacheKey = crypto
      .createHash("md5")
      .update(mtimes.map((m) => m.toString()).join(""))
      .digest("hex");
    if (VERSION_HASH_CACHE[cacheKey] !== undefined) return VERSION_HASH_CACHE[cacheKey];
    const fileHashes = [];
    for (const relFile of hashFiles) {
      fileHashes.push(await util.fileMD5(path.join(gamePath, relFile)));
    }
    const hash = crypto.createHash("md5").update(fileHashes.join("")).digest("hex");
    VERSION_HASH_CACHE[cacheKey] = hash;
    return hash;
  } catch (err) {
    log("warn", `Could not compute hash game version for ${GAME_ID}: ${err}`);
    return undefined;
  }
}

async function resolveGameVersion(gamePath) {
  GAME_VERSION = await setGameVersion(gamePath);
  if (hasVersionFile) {
    const versionFileValue = await readVersionFile(gamePath);
    if (versionFileValue !== undefined) return versionFileValue;
  }
  let version = "0.0.0";
  if (GAME_VERSION === "xbox") {
    // use appxmanifest.xml for Xbox version
    try {
      const appManifest = await fsp.readFile(path.join(gamePath, APPMANIFEST_FILE), "utf8");
      const parsed = await parseStringPromise(appManifest);
      version = parsed?.Package?.Identity?.[0]?.$?.Version;
      return Promise.resolve(version);
    } catch (err) {
      log("error", `Could not read appmanifest.xml file to get Xbox game version: ${err}`);
      return Promise.resolve(version);
    }
  }
  const EXEC_RESOLVED = getExecutable(gamePath); //need to read to account for multiple exe
  const READ_FILE = path.join(gamePath, EXEC_RESOLVED);
  if (exeHasGameVersion) {
    try {
      return await getExeProductVersion(READ_FILE);
    } catch (err) {
      log("error", `Could not read ${READ_FILE} file to get game version: ${err}`);
    }
  }
  const storeVersion = await resolveStoreVersion(gamePath);
  if (storeVersion !== undefined) return storeVersion;
  const hashVersion = await resolveHashVersion(gamePath);
  if (hashVersion !== undefined) return hashVersion;
  //last resort: exe ProductVersion (Unity player version), then "0.0.0". Never throw.
  try {
    version = await getExeProductVersion(READ_FILE);
    return version;
  } catch (err) {
    log("error", `Could not read ${READ_FILE} file to get game version: ${err}`);
    return version;
  } //*/
} //*/

//Notify User to ask if they want to download BepInExConfigManager
async function downloadBepCfgManNotify(api) {
  let isInstalled = isBepCfgManInstalled(api, spec);
  if (!isInstalled) {
    const NOTIF_ID = `${GAME_ID}-bepcfgman`;
    const MOD_NAME = BEPCFGMAN_NAME;
    const MESSAGE = `Would you like to download ${MOD_NAME}?`;
    api.sendNotification({
      id: NOTIF_ID,
      type: "warning",
      message: MESSAGE,
      allowSuppress: true,
      actions: [
        {
          title: "Download BepCfgMan",
          action: (dismiss) => {
            downloadBepCfgMan(api, spec);
            dismiss();
          },
        },
        {
          title: "More",
          action: (dismiss) => {
            api.showDialog(
              "question",
              MESSAGE,
              {
                text:
                  `${MOD_NAME} is a mod that allows you to configure BepInEx mods with and in-game GUI.\n` +
                  `Click the button below to download and install ${MOD_NAME}.\n` +
                  `Once installed, the default key to show the configuration menu is F1.\n`,
              },
              [
                {
                  label: `Download ${MOD_NAME}`,
                  action: () => {
                    downloadBepCfgMan(api, spec);
                    dismiss();
                  },
                },
                { label: "Not Now", action: () => dismiss() },
                {
                  label: "Never Show Again",
                  action: () => {
                    api.suppressNotification(NOTIF_ID);
                    dismiss();
                  },
                },
              ],
            );
          },
        },
      ],
    });
  }
}

//Notify User to ask if they want to download MelonPreferencesManager
async function downloadMelonPrefManNotify(api) {
  let isInstalled = isMelonPrefManInstalled(api, spec);
  if (!isInstalled) {
    const NOTIF_ID = `${GAME_ID}-melonprefman`;
    const MOD_NAME = MELONPREFMAN_NAME;
    const MESSAGE = `Would you like to download ${MOD_NAME}?`;
    api.sendNotification({
      id: NOTIF_ID,
      type: "warning",
      message: MESSAGE,
      allowSuppress: true,
      actions: [
        {
          title: "Download MelPrefMan",
          action: (dismiss) => {
            downloadMelonPrefMan(api, spec);
            dismiss();
          },
        },
        {
          title: "More",
          action: (dismiss) => {
            api.showDialog(
              "question",
              MESSAGE,
              {
                text:
                  `${MOD_NAME} is a mod that allows you to configure MelonLoader mods with and in-game GUI.\n` +
                  `Click the button below to download and install ${MOD_NAME}.\n` +
                  `Once installed, the default key to show the configuration menu is F5.\n` +
                  "\n" +
                  `${MOD_NAME} is installed as a managed mod: it appears in your mod list with its version, and you can disable or remove it from there.\n`,
              },
              [
                {
                  label: `Download ${MOD_NAME}`,
                  action: () => {
                    downloadMelonPrefMan(api, spec);
                    dismiss();
                  },
                },
                { label: "Not Now", action: () => dismiss() },
                {
                  label: "Never Show Again",
                  action: () => {
                    api.suppressNotification(NOTIF_ID);
                    dismiss();
                  },
                },
              ],
            );
          },
        },
      ],
    });
  }
}

function setupNotify(api) {
  const NOTIF_ID = `${GAME_ID}-setup-notify`;
  const MESSAGE = "Special Setup Instructions";
  api.sendNotification({
    id: NOTIF_ID,
    type: "warning",
    message: MESSAGE,
    allowSuppress: true,
    actions: [
      {
        title: "More",
        action: (dismiss) => {
          api.showDialog(
            "question",
            MESSAGE,
            {
              text: `\n` + `TEXT HERE.\n` + `\n` + `TEXT HERE.\n` + `\n`,
            },
            [
              { label: "Acknowledge", action: () => dismiss() },
              {
                label: "Never Show Again",
                action: () => {
                  api.suppressNotification(NOTIF_ID);
                  dismiss();
                },
              },
            ],
          );
        },
      },
    ],
  });
}

async function modFoldersEnsureWritable(gamePath, relPaths) {
  for (let index = 0; index < relPaths.length; index++) {
    await vfs.ensureDirWritableAsync(path.join(gamePath, relPaths[index]));
  }
}

function dotNetMelonNotify(api) {
  const NOTIF_ID = `${GAME_ID}-dotnetmelon-notify`;
  const MESSAGE = `.NET ${MELON_DOTNET_VER} Required`;
  api.sendNotification({
    id: NOTIF_ID,
    type: "warning",
    message: MESSAGE,
    allowSuppress: true,
    actions: [
      {
        title: `Download .NET ${MELON_DOTNET_VER}`,
        action: (dismiss) => {
          try {
            window.api.shell.openUrl(MELON_DOTNET_URL);
          } catch (err) {
            api.showErrorNotification("Failed to open the URL", err, { allowReport: false });
          }
          dismiss();
        },
      },
      {
        title: "More",
        action: (dismiss) => {
          api.showDialog(
            "question",
            MESSAGE,
            {
              text:
                `\n` +
                `MelonLoader requires .NET ${MELON_DOTNET_VER} to be installed on your system for IL2CPP build Unity games, like this game.\n` +
                `\n` +
                `Please install .NET ${MELON_DOTNET_VER} so that MelonLoader can function. Your game may crash at launch if the correct version of .NET is not installed.\n` +
                `\n`,
            },
            [
              {
                label: `Download .NET ${MELON_DOTNET_VER}`,
                action: () => {
                  try {
                    window.api.shell.openUrl(MELON_DOTNET_URL);
                  } catch (err) {
                    api.showErrorNotification("Failed to open the URL", err, {
                      allowReport: false,
                    });
                  }
                  dismiss();
                },
              },
              { label: "Not Now", action: () => dismiss() },
              {
                label: "Never Show Again",
                action: () => {
                  api.suppressNotification(NOTIF_ID);
                  dismiss();
                },
              },
            ],
          );
        },
      },
    ],
  });
}

async function checkDotNetMelon(api) {
  const version = MELON_DOTNET_VER;
  let values = undefined;
  try {
    const buffer = winapi.WithRegOpen(
      //array of objects with values.type and values.key
      DOTNET_REG_HIVE,
      DOTNET_REG_KEY,
      (hkey) => {
        //have to enum in the callback - https://github.com/Nexus-Mods/node-winapi-bindings/blob/master/index.d.ts
        values = winapi.RegEnumValues(hkey); //array of objects with values.type and values.key
      },
    );
    if (!values) {
      dotNetMelonNotify(api); //assume not installed if key not found
      return;
    }
    values = values.map((value) => value.key); //map array to only keys
    const found = values.some((value) => value.startsWith(version)); //find entry starting with correct version number
    if (found) {
      //log('warn', `Found .NET ${version} installation`);
    } else {
      dotNetMelonNotify(api); //assume not installed if key not found
    }
  } catch (err) {
    //*/
    log("warn", `Failed to read .NET registry key: ${err}`);
    dotNetMelonNotify(api);
  }
}

//Setup function
async function setup(discovery, api, gameSpec) {
  //SYNC CODE ////////////////////////////////////
  const state = api.getState();
  GAME_PATH = discovery.path;
  STAGING_FOLDER = selectors.installPathForGame(state, GAME_ID);
  DOWNLOAD_FOLDER = selectors.downloadPathForGame(state, GAME_ID);
  bepinexInstalled = isBepinexInstalled(api, gameSpec);
  melonInstalled = isMelonInstalled(api, gameSpec);
  if (hasCustomLoader) {
    customInstalled = isCustomInstalled(api, spec);
  }
  if (setupNotification) {
    setupNotify(api);
  }
  // ASYNC CODE ///////////////////////////////////
  if (multiExe || hasXbox) {
    GAME_VERSION = await setGameVersion(GAME_PATH);
  }
  if (!isXna) {
    //ASSEMBLY_PATH is the game root here and ASSETS_PATH is a Unity-only folder
    MODTYPE_FOLDERS.push(ASSEMBLY_PATH);
    MODTYPE_FOLDERS.push(ASSETS_PATH);
  }
  await modFoldersEnsureWritable(GAME_PATH, MODTYPE_FOLDERS);
  //REQUIRED: MELONPREFMAN_REQUIREMENTS is built at module load, when GAME_PATH is still '', so the
  //baked-in directCopyPath is relative and would never resolve. setup() runs on every
  //gamemode-activated, so this reassignment precedes every path that reads the field.
  MELONPREFMAN_REQUIREMENTS[0].directCopyPath = path.join(
    GAME_PATH,
    MELON_MODS_PATH,
    MELONPREFMAN_FILE,
  );
  if (!bepinexInstalled && !melonInstalled && !customInstalled) {
    await chooseModLoader(api, spec); //dialog to choose mod loader
  }
  if (
    (bepinexInstalled && melonInstalled) ||
    (bepinexInstalled && customInstalled) ||
    (melonInstalled && customInstalled)
  ) {
    await deconflictModLoaders(api, spec); //deconflict if multiple mod loaders are installed
  } //*/
  bepinexInstalled = isBepinexInstalled(api, gameSpec); //check installs again after install/deconflict
  melonInstalled = isMelonInstalled(api, gameSpec);
  if (hasCustomLoader) {
    customInstalled = isCustomInstalled(api, gameSpec);
  }
  if (bepinexInstalled && allowBepCfgMan) {
    downloadBepCfgManNotify(api, gameSpec); //notification to download BepInExConfigManager
  } //*/
  if (melonInstalled && allowMelPrefMan) {
    downloadMelonPrefManNotify(api, gameSpec); //notification to download MelonPreferencesManager
  } //*/
  if (bepinexInstalled && allowModSettingsMenu) {
    await downloadModSettingsMenuNexus(api, gameSpec); //auto-download Mod Settings Menu from Nexus
  } //*/
  if (melonInstalled && BEPINEX_BUILD === "il2cpp") {
    checkDotNetMelon(api); //check for .NET 6 installation
  } //*/
}

//Let Vortex know about the game
function applyGame(context, gameSpec) {
  const game = {
    //register game
    ...gameSpec.game,
    queryPath: makeFindGame(context.api, gameSpec),
    executable: getExecutable,
    queryModPath: makeGetModPath(context.api, gameSpec),
    requiresLauncher: requiresLauncher,
    setup: async (discovery) => await setup(discovery, context.api, gameSpec),
    getGameVersion: resolveGameVersion,
    supportedTools: tools,
  };
  context.registerGame(game);

  //register mod types
  (gameSpec.modTypes || []).forEach((type, idx) => {
    context.registerModType(
      type.id,
      modTypePriority(type.priority) + idx,
      (gameId) => {
        var _a;
        return (
          gameId === gameSpec.game.id &&
          !!((_a = context.api.getState().settings.gameMode.discovered[gameId]) === null ||
          _a === void 0
            ? void 0
            : _a.path)
        );
      },
      (game) => pathPattern(context.api, game, type.targetPath),
      () => Promise.resolve(false),
      { name: type.name },
    );
  });

  //register mod types explicitly
  if (hasCustomMods) {
    context.registerModType(
      CUSTOM_ID,
      58,
      (gameId) => {
        var _a;
        return (
          gameId === GAME_ID &&
          !!((_a = context.api.getState().settings.gameMode.discovered[gameId]) === null ||
          _a === void 0
            ? void 0
            : _a.path)
        );
      },
      (game) => getCustomFolder(context.api, game),
      () => Promise.resolve(false),
      { name: CUSTOM_NAME },
    ); //*/
    //add more if needed
  }
  if (hasCustomLoader) {
    context.registerModType(
      CUSTOMLOADER_MOD_ID,
      25,
      (gameId) => {
        var _a;
        return (
          gameId === GAME_ID &&
          !!((_a = context.api.getState().settings.gameMode.discovered[gameId]) === null ||
          _a === void 0
            ? void 0
            : _a.path)
        );
      },
      (game) => pathPattern(context.api, game, path.join("{gamePath}", CUSTOMLOADER_MOD_PATH)),
      () => Promise.resolve(false),
      { name: CUSTOMLOADER_MOD_NAME },
    ); //*/
    context.registerModType(
      CUSTOMLOADER_PLUGIN_ID,
      27,
      (gameId) => {
        var _a;
        return (
          gameId === GAME_ID &&
          !!((_a = context.api.getState().settings.gameMode.discovered[gameId]) === null ||
          _a === void 0
            ? void 0
            : _a.path)
        );
      },
      (game) => pathPattern(context.api, game, path.join("{gamePath}", CUSTOMLOADER_PLUGIN_PATH)),
      () => Promise.resolve(false),
      { name: CUSTOMLOADER_PLUGIN_NAME },
    ); //*/
    context.registerModType(
      CUSTOMLOADER_ID,
      60,
      (gameId) => {
        var _a;
        return (
          gameId === GAME_ID &&
          !!((_a = context.api.getState().settings.gameMode.discovered[gameId]) === null ||
          _a === void 0
            ? void 0
            : _a.path)
        );
      },
      (game) => pathPattern(context.api, game, path.join("{gamePath}")),
      () => Promise.resolve(false),
      { name: CUSTOMLOADER_NAME },
    ); //*/
  }

  //register mod types explicitly (due to potentially dynamic DATA_FOLDER)
  context.registerModType(
    ASSEMBLY_ID,
    60,
    (gameId) => {
      var _a;
      return (
        gameId === GAME_ID &&
        !!((_a = context.api.getState().settings.gameMode.discovered[gameId]) === null ||
        _a === void 0
          ? void 0
          : _a.path)
      );
    },
    (game) => pathPattern(context.api, game, path.join("{gamePath}", ASSEMBLY_PATH)),
    () => Promise.resolve(false),
    { name: ASSEMBLY_NAME },
  );
  if (!isXna) {
    //ASSETS_PATH resolves to a Unity data folder that does not exist on an XNA game
    context.registerModType(
      ASSETS_ID,
      62,
      (gameId) => {
        var _a;
        return (
          gameId === GAME_ID &&
          !!((_a = context.api.getState().settings.gameMode.discovered[gameId]) === null ||
          _a === void 0
            ? void 0
            : _a.path)
        );
      },
      (game) => pathPattern(context.api, game, path.join("{gamePath}", ASSETS_PATH)),
      () => Promise.resolve(false),
      { name: ASSETS_NAME },
    );
  }
  if (enableSaveInstaller) {
    //SAVE_PATH switches to the Xbox folder once the Xbox build is detected, so it is read when the folder is asked for
    context.registerModType(
      SAVE_ID,
      64,
      (gameId) => {
        var _a;
        return (
          gameId === GAME_ID &&
          !!((_a = context.api.getState().settings.gameMode.discovered[gameId]) === null ||
          _a === void 0
            ? void 0
            : _a.path)
        );
      },
      (game) => pathPattern(context.api, game, SAVE_PATH),
      () => Promise.resolve(false),
      { name: SAVE_NAME },
    );
  }

  //register the embedded Thunderstore browser page
  if (thunderstoreBrowser) {
    registerThunderstoreBrowser(context, gameSpec, TS_BROWSER_CONFIG);
  }

  //register mod installers
  if (hasCustomLoader) {
    context.registerInstaller(CUSTOMLOADER_ID, 25, testCustomLoader, installCustomLoader);
  }
  context.registerInstaller(BEPINEX_ID, 26, testBepinex, installBepinex);
  if (!isXna) {
    //installing MelonLoader on a game it cannot load would only break the install
    context.registerInstaller(MELON_ID, 27, testMelon, installMelon);
  }
  context.registerInstaller(ROOT_ID, 28, testRoot, installRoot);
  context.registerInstaller(BEPCFGMAN_ID, 29, testBepCfgMan, installBepCfgMan);
  context.registerInstaller(MELONPREFMAN_ID, 30, testMelonPrefMan, installMelonPrefMan);
  context.registerInstaller(ASSEMBLY_ID, 31, testAssembly, installAssembly);
  context.registerInstaller(MODSETTINGSMENU_ID, 32, testModSettingsMenu, installModSettingsMenu);
  context.registerInstaller(`${GAME_ID}-plugin`, 33, testPlugin, (files, workingDir) =>
    installPlugin(context.api, gameSpec, files, workingDir),
  );
  if (hasTextureReplacer) {
    context.registerInstaller(TEXTURES_ID, 35, testTextures, installTextures);
  }
  if (!isXna) {
    //.assets/.resource/.ress are Unity container formats
    context.registerInstaller(ASSETS_ID, 37, testAssets, installAssets);
  }
  if (hasCustomMods) {
    context.registerInstaller(CUSTOM_ID, 39, testCustom, installCustom);
  }
  if (enableSaveInstaller) {
    context.registerInstaller(SAVE_ID, 47, testSave, installSave); //best to only enable if saves are stored in the game's folder
  }
  if (fallbackInstaller) {
    context.registerInstaller(`${GAME_ID}-fallback`, 49, testFallback, (files, destinationPath) =>
      installFallback(context.api, files, destinationPath),
    );
  }

  //register actions
  if (BEPINEX_BUILD === "il2cpp" && !bepinexFromNexus) {
    //a Nexus-hosted fork has no BE build to fetch
    context.registerAction(
      "mod-icons",
      300,
      "open-ext",
      {},
      "Download Latest BepInEx BE",
      () => {
        downloadBepinex(context.api, spec, false);
      },
      () => {
        const state = context.api.getState();
        const gameId = selectors.activeGameId(state);
        return gameId === GAME_ID;
      },
    );
  }
  if (allowBepCfgMan) {
    context.registerAction(
      "mod-icons",
      300,
      "open-ext",
      {},
      "Download BepInExConfigManager",
      () => {
        downloadBepCfgMan(context.api, spec, false);
      },
      () => {
        const state = context.api.getState();
        const gameId = selectors.activeGameId(state);
        return gameId === GAME_ID;
      },
    );
  }
  if (!isXna) {
    context.registerAction(
      "mod-icons",
      300,
      "open-ext",
      {},
      "Download Latest MelonLoader",
      () => {
        if (melonFromNexus) {
          downloadMelonNexus(context.api, spec, false);
        } else {
          downloadMelon(context.api, spec, false);
        }
      },
      () => {
        const state = context.api.getState();
        const gameId = selectors.activeGameId(state);
        return gameId === GAME_ID;
      },
    );
  }
  if (allowMelPrefMan) {
    context.registerAction(
      "mod-icons",
      300,
      "open-ext",
      {},
      "Download MelonPreferencesManager",
      () => {
        downloadMelonPrefMan(context.api, spec, false);
      },
      () => {
        const state = context.api.getState();
        const gameId = selectors.activeGameId(state);
        return gameId === GAME_ID;
      },
    ); //*/
  }
  if (!isXna) {
    //no <Game>_Data folder on an XNA/.NET game
    context.registerAction(
      "mod-icons",
      300,
      "open-ext",
      {},
      "Open Data Folder",
      () => {
        GAME_PATH = getDiscoveryPath(context.api);
        const openPath = path.join(GAME_PATH, DATA_FOLDER);
        try {
          window.api.shell.openFile(openPath);
        } catch (err) {
          context.api.showErrorNotification("Failed to open the file or folder", err, {
            allowReport: false,
          });
        }
      },
      () => {
        const state = context.api.getState();
        const gameId = selectors.activeGameId(state);
        return gameId === GAME_ID;
      },
    );
  }
  if (SAVE_FOLDERNAME !== "XXX") {
    //an unfilled placeholder would give the user a button that opens nothing
    context.registerAction(
      "mod-icons",
      300,
      "open-ext",
      {},
      "Open Save Folder",
      async () => {
        //SAVE_PATH = await getSavePath(context.api);
        try {
          window.api.shell.openFile(SAVE_PATH);
        } catch (err) {
          context.api.showErrorNotification("Failed to open the file or folder", err, {
            allowReport: false,
          });
        }
      },
      () => {
        const state = context.api.getState();
        const gameId = selectors.activeGameId(state);
        return gameId === GAME_ID;
      },
    );
  } //*/
  /*context.registerAction('mod-icons', 300, 'open-ext', {}, 'Open Config Folder', () => {
    try {
      window.api.shell.openFile(CONFIG_PATH);
    } catch (err) {
      context.api.showErrorNotification("Failed to open the file or folder", err, { allowReport: false });
    }
  }, () => {
    const state = context.api.getState();
    const gameId = selectors.activeGameId(state);
    return gameId === GAME_ID;
  }); //*/
  context.registerAction(
    "mod-icons",
    300,
    "open-ext",
    {},
    "Open BepInEx Config",
    () => {
      GAME_PATH = getDiscoveryPath(context.api);
      const openPath = path.join(GAME_PATH, BEP_CONFIG_FILEPATH);
      try {
        window.api.shell.openFile(openPath);
      } catch (err) {
        context.api.showErrorNotification("Failed to open the file or folder", err, {
          allowReport: false,
        });
      }
    },
    () => {
      const state = context.api.getState();
      const gameId = selectors.activeGameId(state);
      return gameId === GAME_ID;
    },
  );
  context.registerAction(
    "mod-icons",
    300,
    "open-ext",
    {},
    "Open BepInEx Log",
    () => {
      GAME_PATH = getDiscoveryPath(context.api);
      const openPath = path.join(GAME_PATH, BEP_LOG_FILEPATH);
      try {
        window.api.shell.openFile(openPath);
      } catch (err) {
        context.api.showErrorNotification("Failed to open the file or folder", err, {
          allowReport: false,
        });
      }
    },
    () => {
      const state = context.api.getState();
      const gameId = selectors.activeGameId(state);
      return gameId === GAME_ID;
    },
  );
  if (!isXna) {
    context.registerAction(
      "mod-icons",
      300,
      "open-ext",
      {},
      "Open MelonLoader Config",
      () => {
        GAME_PATH = getDiscoveryPath(context.api);
        const openPath = path.join(GAME_PATH, MEL_CONFIG_FILEPATH);
        try {
          window.api.shell.openFile(openPath);
        } catch (err) {
          context.api.showErrorNotification("Failed to open the file or folder", err, {
            allowReport: false,
          });
        }
      },
      () => {
        const state = context.api.getState();
        const gameId = selectors.activeGameId(state);
        return gameId === GAME_ID;
      },
    );
    context.registerAction(
      "mod-icons",
      300,
      "open-ext",
      {},
      "Open MelonLoader Log",
      () => {
        GAME_PATH = getDiscoveryPath(context.api);
        const openPath = path.join(GAME_PATH, MEL_LOG_FILEPATH);
        try {
          window.api.shell.openFile(openPath);
        } catch (err) {
          context.api.showErrorNotification("Failed to open the file or folder", err, {
            allowReport: false,
          });
        }
      },
      () => {
        const state = context.api.getState();
        const gameId = selectors.activeGameId(state);
        return gameId === GAME_ID;
      },
    );
  }
  if (PCGAMINGWIKI_URL !== "XXX") {
    //an unfilled placeholder would give the user a dead button
    context.registerAction(
      "mod-icons",
      300,
      "open-ext",
      {},
      "Open PCGamingWiki Page",
      () => {
        try {
          window.api.shell.openUrl(PCGAMINGWIKI_URL);
        } catch (err) {
          context.api.showErrorNotification("Failed to open the URL", err, { allowReport: false });
        }
      },
      () => {
        const state = context.api.getState();
        const gameId = selectors.activeGameId(state);
        return gameId === GAME_ID;
      },
    );
    context.registerAction(
      "mod-icons",
      300,
      "open-ext",
      {},
      "Open Nexus Mods Page",
      () => {
        try {
          window.api.shell.openUrl(`https://www.nexusmods.com/${GAME_ID}/mods`);
        } catch (err) {
          context.api.showErrorNotification("Failed to open the URL", err, { allowReport: false });
        }
      },
      () => {
        const state = context.api.getState();
        const gameId = selectors.activeGameId(state);
        return gameId === GAME_ID;
      },
    );
    context.registerAction(
      "mod-icons",
      300,
      "open-ext",
      {},
      "Open SteamDB Page",
      () => {
        try {
          window.api.shell.openUrl(STEAMDB_URL);
        } catch (err) {
          context.api.showErrorNotification("Failed to open the URL", err, { allowReport: false });
        }
      },
      () => {
        const state = context.api.getState();
        const gameId = selectors.activeGameId(state);
        return gameId === GAME_ID;
      },
    );
  }
  context.registerAction(
    "mod-icons",
    300,
    "open-ext",
    {},
    "View Changelog",
    () => {
      const openPath = path.join(__dirname, "CHANGELOG.md");
      try {
        window.api.shell.openFile(openPath);
      } catch (err) {
        context.api.showErrorNotification("Failed to open the file or folder", err, {
          allowReport: false,
        });
      }
    },
    () => {
      const state = context.api.getState();
      const gameId = selectors.activeGameId(state);
      return gameId === GAME_ID;
    },
  );
  if (EXTENSION_URL !== "XXX") {
    //set once the extension has a Nexus page
    context.registerAction(
      "mod-icons",
      300,
      "open-ext",
      {},
      "Submit Bug Report",
      () => {
        try {
          window.api.shell.openUrl(`${EXTENSION_URL}?tab=bugs`);
        } catch (err) {
          context.api.showErrorNotification("Failed to open the URL", err, { allowReport: false });
        }
      },
      () => {
        const state = context.api.getState();
        const gameId = selectors.activeGameId(state);
        return gameId === GAME_ID;
      },
    );
  }
  context.registerAction(
    "mod-icons",
    300,
    "open-ext",
    {},
    "Open Downloads Folder",
    () => {
      try {
        window.api.shell.openFile(DOWNLOAD_FOLDER);
      } catch (err) {
        context.api.showErrorNotification("Failed to open the file or folder", err, {
          allowReport: false,
        });
      }
    },
    () => {
      const state = context.api.getState();
      const gameId = selectors.activeGameId(state);
      return gameId === GAME_ID;
    },
  );
}

//main function
function main(context) {
  applyGame(context, spec);
  context.once(() => {
    // put code here that should be run (once) when Vortex starts up
    const api = context.api;
    api.onAsync("check-mods-version", (gameId, mods, forced) => {
      if (gameId !== GAME_ID) return Promise.resolve();
      return onCheckModVersion(api, gameId, mods, forced);
    });
    if (thunderstoreBrowser) {
      //claims downloads started from the browse page, and update-checks the mods installed through it
      onceThunderstoreBrowser(api, spec, TS_BROWSER_CONFIG);
    }
    api.onAsync("did-deploy", async (profileId, deployment) => {
      const LAST_ACTIVE_PROFILE = selectors.lastActiveProfileForGame(api.getState(), GAME_ID);
      if (profileId !== LAST_ACTIVE_PROFILE) return;
      bepinexInstalled = isBepinexInstalled(api, spec);
      melonInstalled = isMelonInstalled(api, spec);
      if (hasCustomLoader) {
        customInstalled = isCustomInstalled(api, spec);
      }
      if (!bepinexInstalled && !melonInstalled && !customInstalled) {
        await chooseModLoader(api, spec); //dialog to choose mod loader
      }
      if (
        (bepinexInstalled && melonInstalled) ||
        (bepinexInstalled && customInstalled) ||
        (melonInstalled && customInstalled)
      ) {
        await deconflictModLoaders(api, spec); //deconflict if multiple mod loaders are installed
      } //*/
      /*
      bepinexInstalled = isBepinexInstalled(api, spec); //check installs again after install/deconflict
      melonInstalled = isMelonInstalled(api, spec);
      if (hasCustomLoader) {
        customInstalled = isCustomInstalled(api, spec);
      } //*/
      /*if (bepinexInstalled && allowBepCfgMan) {
        downloadBepCfgManNotify(api, spec); //download BepInExConfigManager
      } //*/
      /*if (melonInstalled && allowMelPrefMan) {
        downloadMelonPrefManNotify(api, spec); //download MelonPreferencesManager
      } //*/
      if (hasCustomLoader && customLoaderInstaller && customInstalled) {
        checkCustomInstalled(api, spec); //check if user has run installer and notify if not
      }
      if (isMelonInstalled(api, spec) && BEPINEX_BUILD === "il2cpp") {
        checkDotNetMelon(api); //check for .NET 6 installation
      } //*/
      return Promise.resolve();
    });
    api.onAsync("did-purge", async (profileId) => {
      const LAST_ACTIVE_PROFILE = selectors.lastActiveProfileForGame(api.getState(), GAME_ID);
      if (profileId !== LAST_ACTIVE_PROFILE) return;
      if (hasCustomLoader) {
        bepinexInstalled = isBepinexInstalled(api, spec);
        melonInstalled = isMelonInstalled(api, spec);
        customInstalled = hasCustomMarker(api); //file check - a mod-based loader has no installer files
        if (customInstalled && customLoaderInstaller) {
          await removeCustomFiles(api, spec); //delete installed files to clean folder
        }
        //*
        customInstalled = isCustomInstalled(api, spec);
        if (!bepinexInstalled && !melonInstalled && !customInstalled) {
          await chooseModLoader(api, spec); //dialog to choose mod loader
        } //*/
      }
      return Promise.resolve();
    });
  });
  return true;
}

// Test if BepInEx is installed
function isBepinexInstalled(api, spec) {
  const state = api.getState();
  const mods = state.persistent.mods[spec.game.id] || {};
  return Object.keys(mods).some((id) => mods[id]?.type === BEPINEX_ID);
}

// Test if MelonLoader is installed
function isMelonInstalled(api, spec) {
  const state = api.getState();
  const mods = state.persistent.mods[spec.game.id] || {};
  return Object.keys(mods).some((id) => mods[id]?.type === MELON_ID);
}

// Test if Custom Mod Loader is installed
function isCustomInstalled(api, spec) {
  const state = api.getState();
  const mods = state.persistent.mods[spec.game.id] || {};
  const idTest = Object.keys(mods).some((id) => mods[id]?.type === CUSTOMLOADER_ID);
  if (!customLoaderInstaller) {
    return idTest;
  }
  GAME_PATH = getDiscoveryPath(api);
  let fileTest = false;
  try {
    fs.statSync(path.join(GAME_PATH, CUSTOMLOADER_MARKER_PATH));
    fileTest = true;
  } catch {
    fileTest = false;
  }
  return idTest || fileTest;
}

// Test if the Custom Mod Loader installer's marker file exists (no notification)
function hasCustomMarker(api) {
  GAME_PATH = getDiscoveryPath(api);
  try {
    fs.statSync(path.join(GAME_PATH, CUSTOMLOADER_MARKER_PATH));
    return true;
  } catch {
    return false;
  }
}

// Test if Custom Mod Loader installer was run (marker file exists), and notify if it was not
function checkCustomInstalled(api, spec) {
  const fileTest = hasCustomMarker(api);
  if (!fileTest) {
    customInstallerNotify(api);
  }
  return fileTest;
}
//Notify user to run Custom Mod Loader Installer if marker file not found
function customInstallerNotify(api) {
  const NOTIF_ID = `${GAME_ID}-custominstaller`;
  const MOD_NAME = CUSTOMLOADER_NAME;
  const MESSAGE = `Run ${MOD_NAME} Installer`;
  api.sendNotification({
    id: NOTIF_ID,
    type: "warning",
    message: MESSAGE,
    allowSuppress: true,
    actions: [
      {
        title: `Run ${MOD_NAME}`,
        action: (dismiss) => {
          runCustom(api);
          dismiss();
        },
      },
      {
        title: "More",
        action: (dismiss) => {
          api.showDialog(
            "question",
            MESSAGE,
            {
              text:
                `\n` +
                `You must run the ${MOD_NAME} installer to install necessary files to the game folder.\n` +
                `\n` +
                `IMPORTANT: Use the default installation options for compatibility with Vortex.\n` +
                `\n` +
                `Use the included tool to launch ${MOD_NAME} installer (button on this notification or in "Dashboard" tab).\n`,
            },
            [
              {
                label: `Run ${MOD_NAME}`,
                action: () => {
                  runCustom(api);
                  dismiss();
                },
              },
              { label: "Continue", action: () => dismiss() },
              {
                label: "Never Show Again",
                action: () => {
                  api.suppressNotification(NOTIF_ID);
                  dismiss();
                },
              },
            ],
          );
        },
      },
    ],
  });
}
function runCustom(api) {
  const TOOL_ID = CUSTOMLOADER_ID;
  const TOOL_NAME = `${CUSTOMLOADER_NAME} Installer`;
  const state = api.store.getState();
  const tool = state?.settings?.gameMode?.discovered?.[GAME_ID]?.tools?.[TOOL_ID] ?? undefined;
  try {
    const TOOL_PATH = tool.path;
    if (TOOL_PATH !== undefined) {
      return api.runExecutable(TOOL_PATH, [], { suggestDeploy: false }).catch((err) =>
        api.showErrorNotification(`Failed to run ${TOOL_NAME}`, err, {
          allowReport: ["EPERM", "EACCES", "ENOENT"].indexOf(err.code) !== -1,
        }),
      );
    } else {
      return api.showErrorNotification(
        `Failed to run ${TOOL_NAME}`,
        `Path to ${TOOL_NAME} executable could not be found. Ensure ${TOOL_NAME} is installed through Vortex.`,
      );
    }
  } catch (err) {
    return api.showErrorNotification(`Failed to run ${TOOL_NAME}`, err, {
      allowReport: ["EPERM", "EACCES", "ENOENT"].indexOf(err.code) !== -1,
    });
  }
}

//Test if BepInExConfigManager is installed
function isBepCfgManInstalled(api, spec) {
  const state = api.getState();
  const mods = state.persistent.mods[spec.game.id] || {};
  return Object.keys(mods).some((id) => mods[id]?.type === BEPCFGMAN_ID);
}

//Test if Mod Settings Menu is installed
function isModSettingsMenuInstalled(api, spec) {
  const state = api.getState();
  const mods = state.persistent.mods[spec.game.id] || {};
  return Object.keys(mods).some((id) => mods[id]?.type === MODSETTINGSMENU_ID);
}

//Test if MelonPreferencesManager is installed. The mod-type check is the real test now that it
//installs as a managed mod (directCopyAsMod); the disk stat is the fallback that still catches a
//not-yet-migrated legacy loose copy at Mods\melonprefmanager.<build>.dll.
function isMelonPrefManInstalled(api, spec) {
  const state = api.getState();
  const mods = state.persistent.mods[spec.game.id] || {};
  let test = Object.keys(mods).some((id) => mods[id]?.type === MELONPREFMAN_ID);
  if (test === false) {
    try {
      GAME_PATH = getDiscoveryPath(api);
      fs.statSync(path.join(GAME_PATH, MELON_MODS_PATH, MELONPREFMAN_FILE));
      test = true;
    } catch {
      test = false;
    }
  }
  return test;
}

// AUTO-DOWNLOADER FUNCTIONS ///////////////////////////////////////////////////////////////////////

//Requirements handled by downloader.js for the loader that is currently installed. NEVER returns
//both loaders: a hybrid game runs exactly one, and installing the other alongside it breaks the game.
//The Bleeding Edge requirement is deliberately absent - it belongs to a different module with a
//different requirement shape, and is returned by getBepinexBeRequirements() instead.
function getRequirements(api) {
  const requirements = [];
  if (isMelonInstalled(api, spec)) {
    requirements.push(...(useMelonNightly ? MELON_NIGHTLY_REQUIREMENTS : MELON_REQUIREMENTS));
    if (allowMelPrefMan) {
      requirements.push(...MELONPREFMAN_REQUIREMENTS);
    }
  } else if (isBepinexInstalled(api, spec)) {
    if (BEPINEX_BUILD === "mono") {
      //IL2CPP BepInEx comes from builds.bepinex.dev, not GitHub
      requirements.push(...BEPINEX_REQUIREMENTS);
    }
    if (allowBepCfgMan) {
      requirements.push(...BEPCFGMAN_REQUIREMENTS);
    }
  }
  return requirements;
}

//builds.bepinex.dev requirements, which the bepinexbe_downloader module owns
function getBepinexBeRequirements(api) {
  //a game-specific fork on a Nexus page has no builds.bepinex.dev entry to check
  if (bepinexFromNexus || BEPINEX_BUILD === "mono" || !isBepinexInstalled(api, spec)) {
    return [];
  }
  return BEPINEX_BE_REQUIREMENTS;
}

async function asyncForEachTestVersion(api, requirements) {
  for (let index = 0; index < requirements.length; index++) {
    await testRequirementVersion(api, requirements[index]);
  }
}

async function onCheckModVersion(api, gameId, mods, forced) {
  try {
    await asyncForEachTestVersion(api, getRequirements(api));
    const beRequirements = getBepinexBeRequirements(api);
    if (beRequirements.length > 0) {
      await checkForBepinexBeUpdate(api, spec, beRequirements);
    }
    log("warn", "Checked requirements versions");
  } catch (err) {
    log("warn", `Failed to test requirement version: ${err}`);
  }
}

// Download BepInEx - the mono build comes from the GitHub release, IL2CPP from a
// builds.bepinex.dev Bleeding Edge build.
async function downloadBepinex(api, gameSpec, check = true) {
  if (bepinexFromNexus) {
    //game-specific fork, published only on the game's own Nexus page
    return downloadBepinexNexus(api, gameSpec, check);
  }
  if (BEPINEX_BUILD === "mono") {
    return download(api, BEPINEX_REQUIREMENTS, !check);
  }
  return downloadBepinexBe(api, gameSpec, BEPINEX_BE_REQUIREMENTS, check);
}

//* Function to auto-download BepInEx from a Nexus Mods page
async function downloadBepinexNexus(api, gameSpec, check = true) {
  let isInstalled = isBepinexInstalled(api, gameSpec);
  if (!isInstalled || !check) {
    const MOD_NAME = BEPINEX_NAME;
    const MOD_TYPE = BEPINEX_ID;
    const NOTIF_ID = `${MOD_TYPE}-installing`;
    const PAGE_ID = BEPINEX_PAGE_NO;
    const FILE_ID = BEPINEX_FILE_NO; //If using a specific file id because "input" below gives an error
    const GAME_DOMAIN = BEPINEX_DOMAIN;
    api.sendNotification({
      //notification indicating install process
      id: NOTIF_ID,
      message: `Installing ${MOD_NAME}`,
      type: "activity",
      noDismiss: true,
      allowSuppress: false,
    });
    if (api.ext?.ensureLoggedIn !== undefined) {
      //make sure user is logged into Nexus Mods account in Vortex
      await api.ext.ensureLoggedIn();
    }
    try {
      let FILE = null;
      let URL = null;
      try {
        //get the mod files information from Nexus
        const modFiles = await api.ext.nexusGetModFiles(GAME_DOMAIN, PAGE_ID);
        //uploaded_time is an ISO string - parseInt on it yields the year for every file, so the
        //sort below would never order anything. uploaded_timestamp is the numeric epoch field.
        const fileTime = (input) => Number.parseInt(input.uploaded_timestamp, 10);
        //a page carrying several main files needs a name filter, or the newest one wins regardless
        //of what it actually is
        const file = modFiles
          .filter((file) => file.category_id === 1)
          .filter(
            (file) =>
              BEPINEX_NEXUS_PATTERN === null ||
              BEPINEX_NEXUS_PATTERN.test(file.name) ||
              BEPINEX_NEXUS_PATTERN.test(file.file_name),
          )
          .sort((lhs, rhs) => fileTime(lhs) - fileTime(rhs))
          .reverse()[0];
        if (file === undefined) {
          throw new VortexError(`No ${MOD_NAME} main file found`, { kind: "process-canceled" });
        }
        FILE = file.file_id;
        URL = `nxm://${GAME_DOMAIN}/mods/${PAGE_ID}/files/${FILE}`;
      } catch {
        // use defined file ID if input is undefined above
        FILE = FILE_ID;
        URL = `nxm://${GAME_DOMAIN}/mods/${PAGE_ID}/files/${FILE}`;
      }
      const dlInfo = {
        //Download the mod
        game: GAME_DOMAIN,
        name: MOD_NAME,
      };
      const dlId = await new Promise((resolve, reject) =>
        api.events.emit(
          "start-download",
          [URL],
          dlInfo,
          undefined,
          (err, result) => (err ? reject(err) : resolve(result)),
          undefined,
          {
            allowInstall: false,
          },
        ),
      );
      const modId = await new Promise((resolve, reject) =>
        api.events.emit("start-install-download", dlId, { allowAutoEnable: false }, (err, result) =>
          err ? reject(err) : resolve(result),
        ),
      );
      const profileId = selectors.lastActiveProfileForGame(api.getState(), gameSpec.game.id);
      const batched = [
        actions.setModsEnabled(api, profileId, [modId], true, {
          allowAutoDeploy: true,
          installed: true,
        }),
        actions.setModType(gameSpec.game.id, modId, MOD_TYPE), // Set the mod type
      ];
      util.batchDispatch(api.store, batched); // Will dispatch both actions
    } catch (err) {
      //Show the user the download page if the download, install process fails
      const errPage = `https://www.nexusmods.com/${GAME_DOMAIN}/mods/${PAGE_ID}/files/?tab=files`;
      api.showErrorNotification(`Failed to download/install ${MOD_NAME}`, err, {
        allowReport: false,
      });
      try {
        window.api.shell.openUrl(errPage);
      } catch (openErr) {
        api.showErrorNotification("Failed to open the URL", openErr, { allowReport: false });
      }
    } finally {
      api.dismissNotification(NOTIF_ID);
    }
  }
} //*/

//* Function to auto-download Mod Settings Menu from Nexus Mods. Silent - no notification asking
//first, unlike downloadBepCfgManNotify - setup() calls this directly whenever allowModSettingsMenu
//is on and BepInEx is installed. check === true (the default, what setup() uses) means "only if
//it is missing"; passing false forces a re-download.
async function downloadModSettingsMenuNexus(api, gameSpec, check = true) {
  let isInstalled = isModSettingsMenuInstalled(api, gameSpec);
  if (!isInstalled || !check) {
    const MOD_NAME = MODSETTINGSMENU_NAME;
    const MOD_TYPE = MODSETTINGSMENU_ID;
    const NOTIF_ID = `${MOD_TYPE}-installing`;
    const PAGE_ID = MODSETTINGSMENU_PAGE_NO;
    const FILE_ID = MODSETTINGSMENU_FILE_NO; //If using a specific file id because "input" below gives an error
    const GAME_DOMAIN = MODSETTINGSMENU_DOMAIN;
    api.sendNotification({
      //notification indicating install process
      id: NOTIF_ID,
      message: `Installing ${MOD_NAME}`,
      type: "activity",
      noDismiss: true,
      allowSuppress: false,
    });
    if (api.ext?.ensureLoggedIn !== undefined) {
      //make sure user is logged into Nexus Mods account in Vortex
      await api.ext.ensureLoggedIn();
    }
    try {
      let FILE = null;
      let URL = null;
      try {
        //get the mod files information from Nexus
        const modFiles = await api.ext.nexusGetModFiles(GAME_DOMAIN, PAGE_ID);
        //uploaded_time is an ISO string - parseInt on it yields the year for every file, so the
        //sort below would never order anything. uploaded_timestamp is the numeric epoch field.
        const fileTime = (input) => Number.parseInt(input.uploaded_timestamp, 10);
        //the page also publishes example/localization mods under the same file category - a name
        //filter keeps those from being picked up instead
        const file = modFiles
          .filter((file) => file.category_id === 1)
          .filter(
            (file) =>
              MODSETTINGSMENU_NEXUS_PATTERN === null ||
              MODSETTINGSMENU_NEXUS_PATTERN.test(file.name) ||
              MODSETTINGSMENU_NEXUS_PATTERN.test(file.file_name),
          )
          .sort((lhs, rhs) => fileTime(lhs) - fileTime(rhs))
          .reverse()[0];
        if (file === undefined) {
          throw new VortexError(`No ${MOD_NAME} main file found`, { kind: "process-canceled" });
        }
        FILE = file.file_id;
        URL = `nxm://${GAME_DOMAIN}/mods/${PAGE_ID}/files/${FILE}`;
      } catch {
        // use defined file ID if input is undefined above
        FILE = FILE_ID;
        URL = `nxm://${GAME_DOMAIN}/mods/${PAGE_ID}/files/${FILE}`;
      }
      const dlInfo = {
        //Download the mod
        game: GAME_DOMAIN,
        name: MOD_NAME,
      };
      const dlId = await new Promise((resolve, reject) =>
        api.events.emit(
          "start-download",
          [URL],
          dlInfo,
          undefined,
          (err, result) => (err ? reject(err) : resolve(result)),
          undefined,
          {
            allowInstall: false,
          },
        ),
      );
      const modId = await new Promise((resolve, reject) =>
        api.events.emit("start-install-download", dlId, { allowAutoEnable: false }, (err, result) =>
          err ? reject(err) : resolve(result),
        ),
      );
      const profileId = selectors.lastActiveProfileForGame(api.getState(), gameSpec.game.id);
      const batched = [
        actions.setModsEnabled(api, profileId, [modId], true, {
          allowAutoDeploy: true,
          installed: true,
        }),
        actions.setModType(gameSpec.game.id, modId, MOD_TYPE), // Set the mod type
      ];
      util.batchDispatch(api.store, batched); // Will dispatch both actions
    } catch (err) {
      //Show the user the download page if the download, install process fails
      const errPage = `https://www.nexusmods.com/${GAME_DOMAIN}/mods/${PAGE_ID}/files/?tab=files`;
      api.showErrorNotification(`Failed to download/install ${MOD_NAME}`, err, {
        allowReport: false,
      });
      try {
        window.api.shell.openUrl(errPage);
      } catch (openErr) {
        api.showErrorNotification("Failed to open the URL", openErr, { allowReport: false });
      }
    } finally {
      api.dismissNotification(NOTIF_ID);
    }
  }
} //*/

// Download MelonLoader from GitHub - the stable release, or the newest alpha-development CI
// build when useMelonNightly is on. Both run through the module; only the requirement differs.
async function downloadMelon(api, gameSpec, check = true) {
  return download(api, useMelonNightly ? MELON_NIGHTLY_REQUIREMENTS : MELON_REQUIREMENTS, !check);
}

//* Function to auto-download MelonLoader from a Nexus Mods page
async function downloadMelonNexus(api, gameSpec, check = true) {
  let isInstalled = isMelonInstalled(api, gameSpec);
  if (!isInstalled || !check) {
    const MOD_NAME = MELON_NAME;
    const MOD_TYPE = MELON_ID;
    const NOTIF_ID = `${MOD_TYPE}-installing`;
    const PAGE_ID = MELON_PAGE_NO;
    const FILE_ID = MELON_FILE_NO; //If using a specific file id because "input" below gives an error
    const GAME_DOMAIN = MELON_DOMAIN;
    api.sendNotification({
      //notification indicating install process
      id: NOTIF_ID,
      message: `Installing ${MOD_NAME}`,
      type: "activity",
      noDismiss: true,
      allowSuppress: false,
    });
    if (api.ext?.ensureLoggedIn !== undefined) {
      //make sure user is logged into Nexus Mods account in Vortex
      await api.ext.ensureLoggedIn();
    }
    try {
      let FILE = null;
      let URL = null;
      try {
        //get the mod files information from Nexus
        const modFiles = await api.ext.nexusGetModFiles(GAME_DOMAIN, PAGE_ID);
        //uploaded_time is an ISO string - parseInt on it yields the year for every file, so the
        //sort below would never order anything. uploaded_timestamp is the numeric epoch field.
        const fileTime = (input) => Number.parseInt(input.uploaded_timestamp, 10);
        //a page carrying several main files needs a name filter, or the newest one wins regardless
        //of what it actually is
        const file = modFiles
          .filter((file) => file.category_id === 1)
          .filter(
            (file) =>
              MELON_NEXUS_PATTERN === null ||
              MELON_NEXUS_PATTERN.test(file.name) ||
              MELON_NEXUS_PATTERN.test(file.file_name),
          )
          .sort((lhs, rhs) => fileTime(lhs) - fileTime(rhs))
          .reverse()[0];
        if (file === undefined) {
          throw new VortexError(`No ${MOD_NAME} main file found`, { kind: "process-canceled" });
        }
        FILE = file.file_id;
        URL = `nxm://${GAME_DOMAIN}/mods/${PAGE_ID}/files/${FILE}`;
      } catch {
        // use defined file ID if input is undefined above
        FILE = FILE_ID;
        URL = `nxm://${GAME_DOMAIN}/mods/${PAGE_ID}/files/${FILE}`;
      }
      const dlInfo = {
        //Download the mod
        game: GAME_DOMAIN,
        name: MOD_NAME,
      };
      const dlId = await new Promise((resolve, reject) =>
        api.events.emit(
          "start-download",
          [URL],
          dlInfo,
          undefined,
          (err, result) => (err ? reject(err) : resolve(result)),
          undefined,
          {
            allowInstall: false,
          },
        ),
      );
      const modId = await new Promise((resolve, reject) =>
        api.events.emit("start-install-download", dlId, { allowAutoEnable: false }, (err, result) =>
          err ? reject(err) : resolve(result),
        ),
      );
      const profileId = selectors.lastActiveProfileForGame(api.getState(), gameSpec.game.id);
      const batched = [
        actions.setModsEnabled(api, profileId, [modId], true, {
          allowAutoDeploy: true,
          installed: true,
        }),
        actions.setModType(gameSpec.game.id, modId, MOD_TYPE), // Set the mod type
      ];
      util.batchDispatch(api.store, batched); // Will dispatch both actions
    } catch (err) {
      //Show the user the download page if the download, install process fails
      const errPage = `https://www.nexusmods.com/${GAME_DOMAIN}/mods/${PAGE_ID}/files/?tab=files`;
      api.showErrorNotification(`Failed to download/install ${MOD_NAME}`, err, {
        allowReport: false,
      });
      try {
        window.api.shell.openUrl(errPage);
      } catch (openErr) {
        api.showErrorNotification("Failed to open the URL", openErr, { allowReport: false });
      }
    } finally {
      api.dismissNotification(NOTIF_ID);
    }
  }
} //*/

//* Function to auto-download Custom Mod Loader from Nexus Mods
async function downloadCustom(api, gameSpec, check = true) {
  let isInstalled = isCustomInstalled(api, gameSpec);
  if (!isInstalled || !check) {
    const MOD_NAME = CUSTOMLOADER_NAME;
    const MOD_TYPE = CUSTOMLOADER_ID;
    const NOTIF_ID = `${MOD_TYPE}-installing`;
    const PAGE_ID = CUSTOMLOADER_PAGE_NO;
    const FILE_ID = CUSTOMLOADER_FILE_NO; //If using a specific file id because "input" below gives an error
    const GAME_DOMAIN = CUSTOMLOADER_DOMAIN;
    api.sendNotification({
      //notification indicating install process
      id: NOTIF_ID,
      message: `Installing ${MOD_NAME}`,
      type: "activity",
      noDismiss: true,
      allowSuppress: false,
    });
    if (api.ext?.ensureLoggedIn !== undefined) {
      //make sure user is logged into Nexus Mods account in Vortex
      await api.ext.ensureLoggedIn();
    }
    try {
      let FILE = null;
      let URL = null;
      try {
        //get the mod files information from Nexus
        const modFiles = await api.ext.nexusGetModFiles(GAME_DOMAIN, PAGE_ID);
        //uploaded_time is an ISO string - parseInt on it yields the year for every file, so the
        //sort below would never order anything. uploaded_timestamp is the numeric epoch field.
        const fileTime = (input) => Number.parseInt(input.uploaded_timestamp, 10);
        //a page carrying several main files needs a name filter, or the newest one wins regardless
        //of what it actually is
        const file = modFiles
          .filter((file) => file.category_id === 1)
          .filter(
            (file) =>
              CUSTOMLOADER_NEXUS_PATTERN === null ||
              CUSTOMLOADER_NEXUS_PATTERN.test(file.name) ||
              CUSTOMLOADER_NEXUS_PATTERN.test(file.file_name),
          )
          .sort((lhs, rhs) => fileTime(lhs) - fileTime(rhs))
          .reverse()[0];
        if (file === undefined) {
          throw new VortexError(`No ${MOD_NAME} main file found`, { kind: "process-canceled" });
        }
        FILE = file.file_id;
        URL = `nxm://${GAME_DOMAIN}/mods/${PAGE_ID}/files/${FILE}`;
      } catch {
        // use defined file ID if input is undefined above
        FILE = FILE_ID;
        URL = `nxm://${GAME_DOMAIN}/mods/${PAGE_ID}/files/${FILE}`;
      }
      const dlInfo = {
        //Download the mod
        game: GAME_DOMAIN,
        name: MOD_NAME,
      };
      const dlId = await new Promise((resolve, reject) =>
        api.events.emit(
          "start-download",
          [URL],
          dlInfo,
          undefined,
          (err, result) => (err ? reject(err) : resolve(result)),
          undefined,
          {
            allowInstall: false,
          },
        ),
      );
      const modId = await new Promise((resolve, reject) =>
        api.events.emit("start-install-download", dlId, { allowAutoEnable: false }, (err, result) =>
          err ? reject(err) : resolve(result),
        ),
      );
      const profileId = selectors.lastActiveProfileForGame(api.getState(), gameSpec.game.id);
      const batched = [
        actions.setModsEnabled(api, profileId, [modId], true, {
          allowAutoDeploy: true,
          installed: true,
        }),
        actions.setModType(gameSpec.game.id, modId, MOD_TYPE), // Set the mod type
      ];
      util.batchDispatch(api.store, batched); // Will dispatch both actions
    } catch (err) {
      //Show the user the download page if the download, install process fails
      const errPage = `https://www.nexusmods.com/${GAME_DOMAIN}/mods/${PAGE_ID}/files/?tab=files`;
      api.showErrorNotification(`Failed to download/install ${MOD_NAME}`, err, {
        allowReport: false,
      });
      try {
        window.api.shell.openUrl(errPage);
      } catch (openErr) {
        api.showErrorNotification("Failed to open the URL", openErr, { allowReport: false });
      }
    } finally {
      api.dismissNotification(NOTIF_ID);
      if (customLoaderInstaller) {
        //run Custom Mod Loader installer if required
        /*
        try {
          GAME_PATH = getDiscoveryPath(api);
          const executable = path.join(GAME_PATH, CUSTOMLOADER_FOLDER, CUSTOMLOADER_EXEC);
          api.runExecutable(executable, [], { suggestDeploy: false });
        } catch (err) {
          api.showErrorNotification(`Failed to run ${MOD_NAME} installer. You must run it manually.`, err, { allowReport: false });
        } //*/
      }
    }
  }
} //*/

// Download BepInExConfigManager from GitHub
async function downloadBepCfgMan(api, gameSpec, check = true) {
  return download(api, BEPCFGMAN_REQUIREMENTS, !check);
} //*/

// Download MelonPreferences Manager from GitHub. The release is a naked .dll, so this requirement
// runs in the module's direct-copy mode: the asset is fetched straight to the MelonLoader Mods
// folder and is never registered as a Vortex mod.
async function downloadMelonPrefMan(api, gameSpec, check = true) {
  return download(api, MELONPREFMAN_REQUIREMENTS, !check);
} //*/

//export to Vortex
module.exports = {
  default: main,
};
