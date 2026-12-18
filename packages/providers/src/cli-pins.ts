import { cliVersionAtLeast } from "./plans";

/**
 * The one way a computer gets its coding CLIs (ADR 0228 §6): pure data, served by the server to every runner
 * (`clis.pins`, `CLI_COPIES_PROTOCOL`) and built into the runner for an older server or none. For each CLI, one
 * version and each system's build at the vendor's own address, with the vendor's hash of it (or, where the vendor
 * publishes none, the one we took when pinning it). A runner runs the person's own copy at this version or newer;
 * otherwise it fetches this build on demand, checks the hash, keeps it in its own folder and runs that one, never
 * touching the person's. `scripts/cli-pins.ts` rewrites the list from the vendors' latest stable releases (the
 * `cli-pins` workflow, daily, as a pull request).
 */
/**
 * The seven coding CLIs, and Git for Windows' portable build (`git`), which Claude Code needs on Windows for its shell
 * (Git Bash) and the runner fetches like a CLI there.
 */
export type PinCli = "claude" | "codex" | "cursor" | "opencode" | "grok" | "antigravity" | "devin" | "git";

export const PIN_CLIS: readonly PinCli[] = [
  "claude",
  "codex",
  "cursor",
  "opencode",
  "grok",
  "antigravity",
  "devin",
  "git",
];

/** A system the runner fetches for: `<os>-<cpu>`, `-musl` on a Linux with musl's libc. */
export type PinPlatform =
  | "darwin-arm64"
  | "darwin-x64"
  | "linux-x64"
  | "linux-arm64"
  | "linux-x64-musl"
  | "linux-arm64-musl"
  | "win32-x64"
  | "win32-arm64";

export const PIN_PLATFORMS: readonly PinPlatform[] = [
  "darwin-arm64",
  "darwin-x64",
  "linux-x64",
  "linux-arm64",
  "linux-x64-musl",
  "linux-arm64-musl",
  "win32-x64",
  "win32-arm64",
];

export interface CliBuild {
  /** The vendor's own https address of this build. */
  url: string;
  hash: { algorithm: "sha256" | "sha512"; value: string };
  /** `file`: the download is the program itself; else an archive unpacked into the copy's folder. */
  archive: "file" | "tar.gz" | "zip";
  /** Leading folders dropped while unpacking (a package whose files sit under one top folder). */
  strip?: number;
  /** The program, relative to the copy's folder (the file's own name for `file`). */
  executable: string;
  /**
   * Files the program is started with, before its own arguments, relative to the copy's folder: Cursor's Windows
   * package is `node.exe` and its `index.js` (its `.cmd` launcher goes through cmd.exe and PowerShell, whose command
   * line is too short for a prompt and requotes it).
   */
  launch?: string[];
  /**
   * The program is made from this file of the package after unpacking (a copy): MinGit ships GNU bash as
   * `usr/bin/sh.exe` only, and bash started as `sh` runs in POSIX mode.
   */
  from?: string;
}

export interface CliPin {
  version: string;
  builds: Partial<Record<PinPlatform, CliBuild>>;
}

export type CliPins = Record<PinCli, CliPin>;

/**
 * What keeps each CLI from updating itself while the runner runs it, set on every process the runner starts: a copy
 * that replaced itself mid-turn would no longer be the one checked, and the person's own updates through its own
 * updater, outside agentes.chat.
 */
export const CLI_NO_SELF_UPDATE: Readonly<Record<string, string>> = {
  DISABLE_AUTOUPDATER: "1",
  OPENCODE_DISABLE_AUTOUPDATE: "true",
  GROK_DISABLE_AUTOUPDATER: "1",
  AGY_CLI_DISABLE_AUTO_UPDATE: "true",
};

const sha256 = (value: string) => ({ algorithm: "sha256" as const, value });
const sha512 = (value: string) => ({ algorithm: "sha512" as const, value });

/**
 * Sources: Claude Code's `manifest.json` per version (sha256, what its installer checks); Codex's release
 * `codex-package_SHA256SUMS` (its Linux packages are musl builds, run on any libc); OpenCode's release assets' sha256;
 * Cursor's and Grok's builds, which come with no published hash, hashed when pinned; the Antigravity CLI's manifests
 * per platform, the ones its installers read (sha512); the Devin CLI's `manifest.json`, the one its installer reads
 * (sha256); MinGit's release assets' sha256. Six of the seven have a build for Windows (ADR 0228 §6); the Devin CLI's
 * Windows builds are left out, since there it doesn't read an account's folder as its home (ADR 0253), and a computer
 * brain with no build for a system doesn't run there (`brainRunsOn`). No build: the runner can't fetch that CLI there
 * and the apps say so (`cli_outdated`, `not_installed`).
 */
export const CLI_PINS: CliPins = {
  claude: {
    version: "2.1.345",
    builds: {
      "darwin-arm64": {
        url: "https://downloads.claude.ai/claude-code-releases/2.1.345/darwin-arm64/claude",
        hash: sha256("5aa4a299fe6fc9d03003c1e98684b2f27ccb9ebf0f29fd0467e98eacd5ab737c"),
        archive: "file",
        executable: "claude",
      },
      "darwin-x64": {
        url: "https://downloads.claude.ai/claude-code-releases/2.1.345/darwin-x64/claude",
        hash: sha256("5e2e7f0ef52ea7de1d9e5442f23e9a2e5591ce534f29dc4aba4539629c4668f9"),
        archive: "file",
        executable: "claude",
      },
      "linux-x64": {
        url: "https://downloads.claude.ai/claude-code-releases/2.1.345/linux-x64/claude",
        hash: sha256("ae700e8ead0ca546017716bb07d708b13647de63e0cb9218eed14f3ec59139d6"),
        archive: "file",
        executable: "claude",
      },
      "linux-arm64": {
        url: "https://downloads.claude.ai/claude-code-releases/2.1.345/linux-arm64/claude",
        hash: sha256("15c947b38f057fae24a172a02f236e5d08dab8377f2c7b152c41905f59975ac1"),
        archive: "file",
        executable: "claude",
      },
      "linux-x64-musl": {
        url: "https://downloads.claude.ai/claude-code-releases/2.1.345/linux-x64-musl/claude",
        hash: sha256("9e126c423aca75b454ee768e5031b9457a490f6efc0e65177270b5be1d7f3ae1"),
        archive: "file",
        executable: "claude",
      },
      "linux-arm64-musl": {
        url: "https://downloads.claude.ai/claude-code-releases/2.1.345/linux-arm64-musl/claude",
        hash: sha256("3040a189f7deb9aa8b3b7736479083e78614e676e8031d62d61c62fcf77948a8"),
        archive: "file",
        executable: "claude",
      },
      "win32-x64": {
        url: "https://downloads.claude.ai/claude-code-releases/2.1.345/win32-x64/claude.exe",
        hash: sha256("80e6fb7edc7adc550fb0845e47e0b260ab1b94bd7a32c12e501966723a0da6e2"),
        archive: "file",
        executable: "claude.exe",
      },
      "win32-arm64": {
        url: "https://downloads.claude.ai/claude-code-releases/2.1.345/win32-arm64/claude.exe",
        hash: sha256("90d5dbb0a8d3f822da7b17703a11161c9d65db2ec8578c3c2086622b744387de"),
        archive: "file",
        executable: "claude.exe",
      },
    },
  },
  codex: {
    version: "0.179.0",
    builds: {
      "darwin-arm64": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.179.0/codex-package-aarch64-apple-darwin.tar.gz",
        hash: sha256("f5ddaf7d46079c0129c96a7f338aaa45720dc01ff0c27354c211e7beeecc9333"),
        archive: "tar.gz",
        executable: "bin/codex",
      },
      "darwin-x64": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.179.0/codex-package-x86_64-apple-darwin.tar.gz",
        hash: sha256("5010d99ff76640592280ef1a9af4b784ea7dd035baddca03894bc32892c03f61"),
        archive: "tar.gz",
        executable: "bin/codex",
      },
      "linux-x64": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.179.0/codex-package-x86_64-unknown-linux-musl.tar.gz",
        hash: sha256("415bdd1152999b6d54c36986fb8f0b6fcf0ed6dfd1fdeab6f3137273cf1eb3cf"),
        archive: "tar.gz",
        executable: "bin/codex",
      },
      "linux-x64-musl": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.179.0/codex-package-x86_64-unknown-linux-musl.tar.gz",
        hash: sha256("415bdd1152999b6d54c36986fb8f0b6fcf0ed6dfd1fdeab6f3137273cf1eb3cf"),
        archive: "tar.gz",
        executable: "bin/codex",
      },
      "linux-arm64": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.179.0/codex-package-aarch64-unknown-linux-musl.tar.gz",
        hash: sha256("2e03124a73bd05e332fca1d82beccdcdc05890ec3629fba919aa4044bec7d179"),
        archive: "tar.gz",
        executable: "bin/codex",
      },
      "linux-arm64-musl": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.179.0/codex-package-aarch64-unknown-linux-musl.tar.gz",
        hash: sha256("2e03124a73bd05e332fca1d82beccdcdc05890ec3629fba919aa4044bec7d179"),
        archive: "tar.gz",
        executable: "bin/codex",
      },
      "win32-x64": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.179.0/codex-package-x86_64-pc-windows-msvc.tar.gz",
        hash: sha256("8de841b1c6a3615a95f573ea20825d8b1f7f3c545a8dc6ebc5c1e0fcb0c1cf16"),
        archive: "tar.gz",
        executable: "bin/codex.exe",
      },
      "win32-arm64": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.179.0/codex-package-aarch64-pc-windows-msvc.tar.gz",
        hash: sha256("0e5247554fdec87255c6c3d660e9f73ed5ed2d5728480d93fc808a7c3778ce6c"),
        archive: "tar.gz",
        executable: "bin/codex.exe",
      },
    },
  },
  cursor: {
    version: "2026.12.15-99da7c2",
    builds: {
      "darwin-arm64": {
        url: "https://downloads.cursor.com/lab/2026.12.15-99da7c2/darwin/arm64/agent-cli-package.tar.gz",
        hash: sha256("d2b3a158776ff32817672cce28e516bf9a0d0e589c7ee37e93ff5c7cf6f1a9dd"),
        archive: "tar.gz",
        strip: 1,
        executable: "cursor-agent",
      },
      "darwin-x64": {
        url: "https://downloads.cursor.com/lab/2026.12.15-99da7c2/darwin/x64/agent-cli-package.tar.gz",
        hash: sha256("9f156e3a6346ff072694acf1d8a9f8b11baca31f8a6d88fedbf1dd55377e2b21"),
        archive: "tar.gz",
        strip: 1,
        executable: "cursor-agent",
      },
      "linux-x64": {
        url: "https://downloads.cursor.com/lab/2026.12.15-99da7c2/linux/x64/agent-cli-package.tar.gz",
        hash: sha256("af67770ce88e20bd9271acf9f72f2b734aa8a1b4d2d3b557691358ced1c46343"),
        archive: "tar.gz",
        strip: 1,
        executable: "cursor-agent",
      },
      "linux-arm64": {
        url: "https://downloads.cursor.com/lab/2026.12.15-99da7c2/linux/arm64/agent-cli-package.tar.gz",
        hash: sha256("9a0046ecf1269b3f58e2254ac2329f2694e40c6ecc1829434597f0bf8bf37c3c"),
        archive: "tar.gz",
        strip: 1,
        executable: "cursor-agent",
      },
      "win32-x64": {
        url: "https://downloads.cursor.com/lab/2026.12.15-99da7c2/windows/x64/agent-cli-package.zip",
        hash: sha256("da84f801731f98867a219aa98735f049268db689df1c160467e36dfa4e58ac85"),
        archive: "zip",
        strip: 1,
        executable: "node.exe",
        launch: ["index.js"],
      },
      "win32-arm64": {
        url: "https://downloads.cursor.com/lab/2026.12.15-99da7c2/windows/arm64/agent-cli-package.zip",
        hash: sha256("9bd9f126ed3b007a91163a289a192277493c70f925ad86f553408f382b101012"),
        archive: "zip",
        strip: 1,
        executable: "node.exe",
        launch: ["index.js"],
      },
    },
  },
  opencode: {
    version: "2.6.4",
    builds: {
      "darwin-arm64": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.6.4/opencode-darwin-arm64.zip",
        hash: sha256("48cf893a28a3df18c03a541a2174dfe35fd0cdb316ceb841544500bcfaafc197"),
        archive: "zip",
        executable: "opencode",
      },
      "darwin-x64": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.6.4/opencode-darwin-x64.zip",
        hash: sha256("f96d1a9c8db1c083edcff77414a8ff401449d66f388a817d3492eca99da63a18"),
        archive: "zip",
        executable: "opencode",
      },
      "linux-x64": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.6.4/opencode-linux-x64.tar.gz",
        hash: sha256("df2551f1e95cb7f2a2582643303693faf09d0cda16689d5f9f7b1ff380bdd170"),
        archive: "tar.gz",
        executable: "opencode",
      },
      "linux-arm64": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.6.4/opencode-linux-arm64.tar.gz",
        hash: sha256("14416c34a8b777a9f4f1631eb17b6c4d075c0c7b9a715d45eb7782217437af19"),
        archive: "tar.gz",
        executable: "opencode",
      },
      "linux-x64-musl": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.6.4/opencode-linux-x64-musl.tar.gz",
        hash: sha256("44dce88b7c3c451a78b082c430b2a554fa3abcd55df67f09fb0c3a0f45fda401"),
        archive: "tar.gz",
        executable: "opencode",
      },
      "linux-arm64-musl": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.6.4/opencode-linux-arm64-musl.tar.gz",
        hash: sha256("a6a3550d8d43f33e8060be859e170cba998dda924fcc870179f0a161f05f6776"),
        archive: "tar.gz",
        executable: "opencode",
      },
      "win32-x64": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.6.4/opencode-windows-x64.zip",
        hash: sha256("7c4144022253c815081f220c9a41ec1dd0177f731b3c82a433d581aea9d7b760"),
        archive: "zip",
        executable: "opencode.exe",
      },
      "win32-arm64": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.6.4/opencode-windows-arm64.zip",
        hash: sha256("573f4637ea57a3b8032070e3e0ffcc5ac928cbc1e3d0e24684b57635f5a45663"),
        archive: "zip",
        executable: "opencode.exe",
      },
    },
  },
  grok: {
    version: "1.0.112",
    builds: {
      "darwin-arm64": {
        url: "https://x.ai/cli/grok-1.0.112-macos-aarch64",
        hash: sha256("ac589c5944722f099731e54e6e8ed13964c87a84440efc97fe7a73105c04dbd0"),
        archive: "file",
        executable: "grok",
      },
      "darwin-x64": {
        url: "https://x.ai/cli/grok-1.0.112-macos-x86_64",
        hash: sha256("7216ae4fbdde3ed0aac383c7857e672d4b2e1e2425b1b41038967cfe5b45d75b"),
        archive: "file",
        executable: "grok",
      },
      "linux-x64": {
        url: "https://x.ai/cli/grok-1.0.112-linux-x86_64",
        hash: sha256("ceafd11e39f97a608b7ff467bc7830a4f2102ae5ca2465445f032c12e2233145"),
        archive: "file",
        executable: "grok",
      },
      "linux-arm64": {
        url: "https://x.ai/cli/grok-1.0.112-linux-aarch64",
        hash: sha256("9c6df4f65f27989298260b52bc206404472b2b878b803cf094115fbac07b9d27"),
        archive: "file",
        executable: "grok",
      },
      "win32-x64": {
        url: "https://x.ai/cli/grok-1.0.112-windows-x86_64.exe",
        hash: sha256("9cd389579967435c9275ce39557fdd8d90bb297cc80e994468b01b5b3f0acb3f"),
        archive: "file",
        executable: "grok.exe",
      },
      "win32-arm64": {
        url: "https://x.ai/cli/grok-1.0.112-windows-aarch64.exe",
        hash: sha256("5fc439b9422fc204349e21acd1374923e5c9798d5e06cae0ce238dbb8bbdddaf"),
        archive: "file",
        executable: "grok.exe",
      },
    },
  },
  antigravity: {
    version: "1.6.0",
    builds: {
      "darwin-arm64": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.6.0-6289397793030144/darwin-arm/cli_mac_arm64.tar.gz",
        hash: sha512("26c6467ccb35f97d8b23b42fd4aa2afe65d9dfa908126bfb7b8e3ef5f5b20ed4c19baa471a9c078c8ea9cf4f680b91fa5aa61414b825dcbe81e955054b3e6a4d"),
        archive: "tar.gz",
        executable: "antigravity",
      },
      "darwin-x64": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.6.0-6289397793030144/darwin-x64/cli_mac_x64.tar.gz",
        hash: sha512("c0e86507afb1d1e5d7bfafbda5d64c234c4aa93373b59c071c0d04555519616b1afc780436ad3fc7313a479a79f39b7cb466c57d4f2a12bf5a6ac5949e44e7a4"),
        archive: "tar.gz",
        executable: "antigravity",
      },
      "linux-x64": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.6.0-6289397793030144/linux-x64/cli_linux_x64.tar.gz",
        hash: sha512("213ec4765c6d34a570a65755ab67ffb3f64888be7481e2359873aaaa828a99bda23e8b982375a560d05026b52fa12a4750e791b129b78659a35a4fc0669ca843"),
        archive: "tar.gz",
        executable: "antigravity",
      },
      "linux-arm64": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.6.0-6289397793030144/linux-arm/cli_linux_arm64.tar.gz",
        hash: sha512("ca6f71b519e4d00c010dc15895c49eddf51cd7701cd2a8c2629b2fa29d5e5f383600988d18f240531cf4318561315e2f133e51cb92d6e7b28043a152de8a4564"),
        archive: "tar.gz",
        executable: "antigravity",
      },
      "linux-x64-musl": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.6.0-6289397793030144/linux-x64-musl/cli_linux_x64_musl.tar.gz",
        hash: sha512("4d24a41fa3bad8db9d303969db2004d6bd5bc9392747c27d8fe739f048fc59ffade4c66ab97ae84814b07de8d66ebd1cf97a07b1e084655532da2487ae6c3fbc"),
        archive: "tar.gz",
        executable: "antigravity",
      },
      "linux-arm64-musl": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.6.0-6289397793030144/linux-arm-musl/cli_linux_arm64_musl.tar.gz",
        hash: sha512("b765827e9b8c57d50504959c69c263db94e11baa0f7be08c4cef823522a238a2e203de03130d7cfb53a31f4756c3cdb45d0d7440cfcdb8339bbbff698412e029"),
        archive: "tar.gz",
        executable: "antigravity",
      },
      "win32-x64": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.6.0-6289397793030144/windows-x64/cli_windows_x64.exe",
        hash: sha512("46ee993d922181586014b1a216a3463fd7fab42e6d13403bd3a6211472284ba4ecf61bb6c7d26aa3fa1c5f885a2fcfb1e5c27e6886800a86a5ca782d3881d130"),
        archive: "file",
        executable: "agy.exe",
      },
      "win32-arm64": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.6.0-6289397793030144/windows-arm/cli_windows_arm64.exe",
        hash: sha512("134d9edf4015079a233dd36b50b676b82a331d3abd8d97b7afdb98b830b9f85541ae1fd026d55d442e48872f122a3aed4ca6a831febab636ae8a95ca3e721a22"),
        archive: "file",
        executable: "agy.exe",
      },
    },
  },
  devin: {
    version: "3000.17.20",
    builds: {
      "darwin-arm64": {
        url: "https://static.devin.ai/cli/3000.17.20/devin-3000.17.20-aarch64-apple-darwin.tar.gz",
        hash: sha256("3d3d5e31f123eaa31f856cd4eeefa4ebf924642ccc58ad199ba2dc39d8337bce"),
        archive: "tar.gz",
        executable: "bin/devin",
      },
      "darwin-x64": {
        url: "https://static.devin.ai/cli/3000.17.20/devin-3000.17.20-x86_64-apple-darwin.tar.gz",
        hash: sha256("763534d55761bf8b6587f38acb21fca0dcbd4029c950d2af428d7229b05fb811"),
        archive: "tar.gz",
        executable: "bin/devin",
      },
      "linux-x64": {
        url: "https://static.devin.ai/cli/3000.17.20/devin-3000.17.20-x86_64-unknown-linux.tar.gz",
        hash: sha256("a78743a1469192f4d747a6bda4b20781b86d1c7820a4f85012eccb0e11edec18"),
        archive: "tar.gz",
        executable: "bin/devin",
      },
      "linux-arm64": {
        url: "https://static.devin.ai/cli/3000.17.20/devin-3000.17.20-aarch64-unknown-linux.tar.gz",
        hash: sha256("5d029c66ba12c87b300fb3b5b1635959a1afde421f2e7925d2857cf770a63125"),
        archive: "tar.gz",
        executable: "bin/devin",
      },
      "linux-x64-musl": {
        url: "https://static.devin.ai/cli/3000.17.20/devin-3000.17.20-x86_64-unknown-linux.tar.gz",
        hash: sha256("a78743a1469192f4d747a6bda4b20781b86d1c7820a4f85012eccb0e11edec18"),
        archive: "tar.gz",
        executable: "bin/devin",
      },
      "linux-arm64-musl": {
        url: "https://static.devin.ai/cli/3000.17.20/devin-3000.17.20-aarch64-unknown-linux.tar.gz",
        hash: sha256("5d029c66ba12c87b300fb3b5b1635959a1afde421f2e7925d2857cf770a63125"),
        archive: "tar.gz",
        executable: "bin/devin",
      },
    },
  },
  // Git for Windows' portable build (github.com/git-for-windows/git releases, their sha256), on Windows only: Claude
  // Code's shell there is Git Bash.
  git: {
    version: "2.56.1",
    builds: {
      "win32-x64": {
        url: "https://github.com/git-for-windows/git/releases/download/v2.56.1.windows.1/MinGit-2.56.1-64-bit.zip",
        hash: sha256("4a92850b6e917da4fd010669b614b55dccf5b0ec333a534cc4be4700dfefdafd"),
        archive: "zip",
        executable: "usr/bin/bash.exe",
        from: "usr/bin/sh.exe",
      },
      "win32-arm64": {
        url: "https://github.com/git-for-windows/git/releases/download/v2.56.1.windows.1/MinGit-2.56.1-arm64.zip",
        hash: sha256("96571e442e90523a90e5fd8661b4c4e43bc192910f3c6db938816e6955b4cc8c"),
        archive: "zip",
        executable: "usr/bin/bash.exe",
        from: "usr/bin/sh.exe",
      },
    },
  },
};

/** This system's name in the pins (`darwin-arm64`, `linux-x64-musl`…); null: a system no CLI is pinned for. */
export function pinPlatformOf(platform: string, arch: string, musl: boolean): PinPlatform | null {
  const cpu = arch === "x64" || arch === "amd64" ? "x64" : arch === "arm64" || arch === "aarch64" ? "arm64" : null;
  if (!cpu) return null;
  if (platform === "darwin") return `darwin-${cpu}`;
  if (platform === "linux") return musl ? `linux-${cpu}-musl` : `linux-${cpu}`;
  if (platform === "win32") return `win32-${cpu}`;
  return null;
}

/** The person's own copy runs when it is at the pinned version or newer (a line with no version never does). */
export const ownCopyServes = (pin: CliPin, versionLine: string | null | undefined) =>
  cliVersionAtLeast(versionLine, pin.version) === true;

const HEX = { sha256: /^[0-9a-f]{64}$/, sha512: /^[0-9a-f]{128}$/ } as const;
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const SAFE_PATH = /^(?!\/)(?!.*\.\.)[\w.@/-]{1,120}$/;

/**
 * A pin list as the runner takes it from the wire: https addresses only, a well-formed hash, a relative program path
 * with no `..`. A CLI or build that doesn't pass is left out; null when nothing does.
 */
export function parseCliPins(v: unknown): Partial<CliPins> | null {
  if (!isObj(v)) return null;
  const out: Partial<CliPins> = {};
  for (const cli of PIN_CLIS) {
    const pin = v[cli];
    if (!isObj(pin) || typeof pin.version !== "string" || !/^[\w.+-]{1,60}$/.test(pin.version)) continue;
    if (!isObj(pin.builds)) continue;
    const builds: CliPin["builds"] = {};
    for (const platform of PIN_PLATFORMS) {
      const b = pin.builds[platform];
      if (!isObj(b) || typeof b.url !== "string" || !b.url.startsWith("https://") || b.url.length > 500) continue;
      const hash = b.hash;
      if (!isObj(hash) || (hash.algorithm !== "sha256" && hash.algorithm !== "sha512")) continue;
      if (typeof hash.value !== "string" || !HEX[hash.algorithm].test(hash.value)) continue;
      if (b.archive !== "file" && b.archive !== "tar.gz" && b.archive !== "zip") continue;
      if (typeof b.executable !== "string" || !SAFE_PATH.test(b.executable)) continue;
      const strip = typeof b.strip === "number" && Number.isInteger(b.strip) && b.strip >= 0 && b.strip <= 3;
      const launch = b.launch;
      if (
        launch !== undefined &&
        !(
          Array.isArray(launch) &&
          launch.length <= 4 &&
          launch.every((f) => typeof f === "string" && SAFE_PATH.test(f))
        )
      ) {
        continue;
      }
      if (b.from !== undefined && (typeof b.from !== "string" || !SAFE_PATH.test(b.from))) continue;
      builds[platform] = {
        url: b.url,
        hash: { algorithm: hash.algorithm, value: hash.value },
        archive: b.archive,
        executable: b.executable,
        ...(strip ? { strip: b.strip as number } : {}),
        ...(Array.isArray(launch) && launch.length ? { launch: launch as string[] } : {}),
        ...(typeof b.from === "string" ? { from: b.from } : {}),
      };
    }
    if (Object.keys(builds).length) out[cli] = { version: pin.version, builds };
  }
  return Object.keys(out).length ? out : null;
}
