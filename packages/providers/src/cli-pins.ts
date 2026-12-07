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
    version: "2.1.332",
    builds: {
      "darwin-arm64": {
        url: "https://downloads.claude.ai/claude-code-releases/2.1.332/darwin-arm64/claude",
        hash: sha256("5b8214f8f082f3187420b27b4063b9b4f4d9412cd66ea436d6d1966ad582700f"),
        archive: "file",
        executable: "claude",
      },
      "darwin-x64": {
        url: "https://downloads.claude.ai/claude-code-releases/2.1.332/darwin-x64/claude",
        hash: sha256("3ceb285194091d45b150561ac5d58ab5a58cddcdc6d086f883039a652c037cfa"),
        archive: "file",
        executable: "claude",
      },
      "linux-x64": {
        url: "https://downloads.claude.ai/claude-code-releases/2.1.332/linux-x64/claude",
        hash: sha256("a2df1f41bb00250992926420d0063f89b127cb81abdd284dbefb80c50ff1d026"),
        archive: "file",
        executable: "claude",
      },
      "linux-arm64": {
        url: "https://downloads.claude.ai/claude-code-releases/2.1.332/linux-arm64/claude",
        hash: sha256("50c305fcb8912851ce774429131d94ed6f84edbe3d8d0ed7a59dade5d893acc0"),
        archive: "file",
        executable: "claude",
      },
      "linux-x64-musl": {
        url: "https://downloads.claude.ai/claude-code-releases/2.1.332/linux-x64-musl/claude",
        hash: sha256("81f466623d672aed9504ad29b8bb2f240b24f3cc05c255054649250720a1900f"),
        archive: "file",
        executable: "claude",
      },
      "linux-arm64-musl": {
        url: "https://downloads.claude.ai/claude-code-releases/2.1.332/linux-arm64-musl/claude",
        hash: sha256("122dd3751257a9e769d8c08b19d16e45f3e86c43a09e18d7182fc01c81143246"),
        archive: "file",
        executable: "claude",
      },
      "win32-x64": {
        url: "https://downloads.claude.ai/claude-code-releases/2.1.332/win32-x64/claude.exe",
        hash: sha256("e6652f9170a07df45f1db3e0520f1df0f7b385181ff74f70f49398a67b5fd320"),
        archive: "file",
        executable: "claude.exe",
      },
      "win32-arm64": {
        url: "https://downloads.claude.ai/claude-code-releases/2.1.332/win32-arm64/claude.exe",
        hash: sha256("3e5f5a60279364592f2be7b35a7812f8474e5c8ac809203ceb0a4b12bcd02f32"),
        archive: "file",
        executable: "claude.exe",
      },
    },
  },
  codex: {
    version: "0.174.0",
    builds: {
      "darwin-arm64": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.174.0/codex-package-aarch64-apple-darwin.tar.gz",
        hash: sha256("60613f4f92d319ffc3065b8c07bb1339069eaec7b8e29050c69aed1f59224ef5"),
        archive: "tar.gz",
        executable: "bin/codex",
      },
      "darwin-x64": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.174.0/codex-package-x86_64-apple-darwin.tar.gz",
        hash: sha256("e42d50f29bdc504ea98813f3057a03a56b806b1ad972a389b27bd86a528bfa2b"),
        archive: "tar.gz",
        executable: "bin/codex",
      },
      "linux-x64": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.174.0/codex-package-x86_64-unknown-linux-musl.tar.gz",
        hash: sha256("c354d08714521549f1b7f68de00c1eceab1672ef621f421e803ba056a7a51013"),
        archive: "tar.gz",
        executable: "bin/codex",
      },
      "linux-x64-musl": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.174.0/codex-package-x86_64-unknown-linux-musl.tar.gz",
        hash: sha256("c354d08714521549f1b7f68de00c1eceab1672ef621f421e803ba056a7a51013"),
        archive: "tar.gz",
        executable: "bin/codex",
      },
      "linux-arm64": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.174.0/codex-package-aarch64-unknown-linux-musl.tar.gz",
        hash: sha256("9f1bb312a958178ac3e08a1cadb39a9f1a7eaa8db49de69108e53c4500a5e90a"),
        archive: "tar.gz",
        executable: "bin/codex",
      },
      "linux-arm64-musl": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.174.0/codex-package-aarch64-unknown-linux-musl.tar.gz",
        hash: sha256("9f1bb312a958178ac3e08a1cadb39a9f1a7eaa8db49de69108e53c4500a5e90a"),
        archive: "tar.gz",
        executable: "bin/codex",
      },
      "win32-x64": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.174.0/codex-package-x86_64-pc-windows-msvc.tar.gz",
        hash: sha256("046e192bf216ee99937a2fbfec376446a1aa3fc4983099e5f7b2f037c76b7bee"),
        archive: "tar.gz",
        executable: "bin/codex.exe",
      },
      "win32-arm64": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.174.0/codex-package-aarch64-pc-windows-msvc.tar.gz",
        hash: sha256("14be25935b91298592df93b5396a534f4881abf9afea99fde44280fcd4ae909a"),
        archive: "tar.gz",
        executable: "bin/codex.exe",
      },
    },
  },
  cursor: {
    version: "2026.12.04-3564be9",
    builds: {
      "darwin-arm64": {
        url: "https://downloads.cursor.com/lab/2026.12.04-3564be9/darwin/arm64/agent-cli-package.tar.gz",
        hash: sha256("9a4e9409f1c7505827289229a8c8327c2ab5796226402f094e1a8cc8e9c5d91d"),
        archive: "tar.gz",
        strip: 1,
        executable: "cursor-agent",
      },
      "darwin-x64": {
        url: "https://downloads.cursor.com/lab/2026.12.04-3564be9/darwin/x64/agent-cli-package.tar.gz",
        hash: sha256("8277f3e9690321c01152dbd2afaa6ae42e03bf5164409b89b6f23aac8d74088c"),
        archive: "tar.gz",
        strip: 1,
        executable: "cursor-agent",
      },
      "linux-x64": {
        url: "https://downloads.cursor.com/lab/2026.12.04-3564be9/linux/x64/agent-cli-package.tar.gz",
        hash: sha256("49a6a2d2c1aa87ad1156d1e639bdefc679c698e90191f7ef591803824063bc68"),
        archive: "tar.gz",
        strip: 1,
        executable: "cursor-agent",
      },
      "linux-arm64": {
        url: "https://downloads.cursor.com/lab/2026.12.04-3564be9/linux/arm64/agent-cli-package.tar.gz",
        hash: sha256("53792978c23e6fdd50f7153908a3e0a4afa41d861026c16fd745959eaaf5ee44"),
        archive: "tar.gz",
        strip: 1,
        executable: "cursor-agent",
      },
      "win32-x64": {
        url: "https://downloads.cursor.com/lab/2026.12.04-3564be9/windows/x64/agent-cli-package.zip",
        hash: sha256("5283233b102e2e03062aae863cf93f94a036666aa449940e76980107cdfa7b6b"),
        archive: "zip",
        strip: 1,
        executable: "node.exe",
        launch: ["index.js"],
      },
      "win32-arm64": {
        url: "https://downloads.cursor.com/lab/2026.12.04-3564be9/windows/arm64/agent-cli-package.zip",
        hash: sha256("83516a5f4eb3233c78e4edb3e37f855fc47a905af6374b0664d314e2d465fd29"),
        archive: "zip",
        strip: 1,
        executable: "node.exe",
        launch: ["index.js"],
      },
    },
  },
  opencode: {
    version: "2.4.5",
    builds: {
      "darwin-arm64": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.4.5/opencode-darwin-arm64.zip",
        hash: sha256("97077ee772f5ec5f6a5ab9c8365b1022c3fe83368f4aec83d38eb544dfb3400e"),
        archive: "zip",
        executable: "opencode",
      },
      "darwin-x64": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.4.5/opencode-darwin-x64.zip",
        hash: sha256("22dd67fc7d02acae1e9d0a3241fc39212aad43357bfee97bd2344f8da2bf1c86"),
        archive: "zip",
        executable: "opencode",
      },
      "linux-x64": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.4.5/opencode-linux-x64.tar.gz",
        hash: sha256("51a439e5522d4dd05c2ac8e97cf3cfddeffdc3d4116f644acb901741d940fdff"),
        archive: "tar.gz",
        executable: "opencode",
      },
      "linux-arm64": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.4.5/opencode-linux-arm64.tar.gz",
        hash: sha256("d9728b00903624972871c9c19d5c66a1851f8499d532c93666acf5a465454a5e"),
        archive: "tar.gz",
        executable: "opencode",
      },
      "linux-x64-musl": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.4.5/opencode-linux-x64-musl.tar.gz",
        hash: sha256("1e6462599dc1ba45bd94a5c8a30b7a58939a1296ef801512f962cdd1758ed546"),
        archive: "tar.gz",
        executable: "opencode",
      },
      "linux-arm64-musl": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.4.5/opencode-linux-arm64-musl.tar.gz",
        hash: sha256("77e69cecf73860933f9b6ef2f5950fb93c54a81ab8fa85908ca01f5167db9af5"),
        archive: "tar.gz",
        executable: "opencode",
      },
      "win32-x64": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.4.5/opencode-windows-x64.zip",
        hash: sha256("81c16317fe4edc8cdc550219b059cf57baa585bbf63c0233700add9eefe04c20"),
        archive: "zip",
        executable: "opencode.exe",
      },
      "win32-arm64": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.4.5/opencode-windows-arm64.zip",
        hash: sha256("17c6f93af9dd402948c441166b5232798a647de3790594bb918ce1ee889de04f"),
        archive: "zip",
        executable: "opencode.exe",
      },
    },
  },
  grok: {
    version: "1.0.104",
    builds: {
      "darwin-arm64": {
        url: "https://x.ai/cli/grok-1.0.104-macos-aarch64",
        hash: sha256("c7e41cfa17ff46bc7098e52cb5f820fb29bac48e8e99b5aba245da1edc7a4a1b"),
        archive: "file",
        executable: "grok",
      },
      "darwin-x64": {
        url: "https://x.ai/cli/grok-1.0.104-macos-x86_64",
        hash: sha256("0296742c7293efc6565553421188e4045fed919481dfdbc229307416fc1ce641"),
        archive: "file",
        executable: "grok",
      },
      "linux-x64": {
        url: "https://x.ai/cli/grok-1.0.104-linux-x86_64",
        hash: sha256("04d1d6192c3e9f0f3ae1b646444309d79e6fa9ec02bbcc7ba57f384b8d0406b1"),
        archive: "file",
        executable: "grok",
      },
      "linux-arm64": {
        url: "https://x.ai/cli/grok-1.0.104-linux-aarch64",
        hash: sha256("001c0e0e1cafe59eebc10fee070037efe3df2b96484e50e502671c7f5a88391d"),
        archive: "file",
        executable: "grok",
      },
      "win32-x64": {
        url: "https://x.ai/cli/grok-1.0.104-windows-x86_64.exe",
        hash: sha256("7c0bf422a27959e68bb6e9ef6edffe3320b75337b40d0f5b45996dc330ef1eb3"),
        archive: "file",
        executable: "grok.exe",
      },
      "win32-arm64": {
        url: "https://x.ai/cli/grok-1.0.104-windows-aarch64.exe",
        hash: sha256("8ee57bdb6aaca2c38542292fc6a7352a6be392a25f753041550556e35de65cc4"),
        archive: "file",
        executable: "grok.exe",
      },
    },
  },
  antigravity: {
    version: "1.5.25",
    builds: {
      "darwin-arm64": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.25-4542227695927296/darwin-arm/cli_mac_arm64.tar.gz",
        hash: sha512("e007426b67a3fbff14bd954c1061cb839b3229562731a5a4968448bddcf4a68c0d6d55e5ed6de0bbf049673e31a4fd3b50522848b6e0c142996ed79352c2e40a"),
        archive: "tar.gz",
        executable: "antigravity",
      },
      "darwin-x64": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.25-4542227695927296/darwin-x64/cli_mac_x64.tar.gz",
        hash: sha512("243220c0275aa4349300cbbe9e59da3ed0eb60c753d0acaada777aa5bfe5862a03cc883df19e2cd126ed3e537d10faf1d38681ec61cb0e4edf278fb6300ccac5"),
        archive: "tar.gz",
        executable: "antigravity",
      },
      "linux-x64": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.25-4542227695927296/linux-x64/cli_linux_x64.tar.gz",
        hash: sha512("b14aeb6be86ba4111ed327e18c6b7b624bb17d34dbf9d72b9e3abb77af7caf1108a45fe6f480764f1e95adeb684bc4112642bc0ce4d5a7637a6eef74edf85e0a"),
        archive: "tar.gz",
        executable: "antigravity",
      },
      "linux-arm64": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.25-4542227695927296/linux-arm/cli_linux_arm64.tar.gz",
        hash: sha512("dc0b974affde9623b159eec34d72fd48f0d220538a7fa60c68ff78615e65b732a3e02069f0c46c3c7d25493a19f9a6da6fe60dd71d35dc3eb1dc5718b747d446"),
        archive: "tar.gz",
        executable: "antigravity",
      },
      "linux-x64-musl": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.25-4542227695927296/linux-x64-musl/cli_linux_x64_musl.tar.gz",
        hash: sha512("2b61481376d21aae1bd1f940b23b10a84aa7c123e7fd6c07983b9de1899969eabdc1a19a480d4aa94a30eed02ab7f4a6eefae5922c67f486aea93fb8b5f8820a"),
        archive: "tar.gz",
        executable: "antigravity",
      },
      "linux-arm64-musl": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.25-4542227695927296/linux-arm-musl/cli_linux_arm64_musl.tar.gz",
        hash: sha512("cb8e95157889f8b38b32eaa75b530473e602cdc800b7026ca30aae31fe3acd0ccfe7ad4f77f682350455f9507756811fe83d6835e7198eb89109cef1bf250195"),
        archive: "tar.gz",
        executable: "antigravity",
      },
      "win32-x64": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.25-4542227695927296/windows-x64/cli_windows_x64.exe",
        hash: sha512("e1fed5a7e87a1235822a3714f898481bffa0597be98fa72bc6b1fce7e31930daf1b0d47c1d6ba949202d8853862551b3c9ab382d7c935a7af0e1d0bbc646f2e5"),
        archive: "file",
        executable: "agy.exe",
      },
      "win32-arm64": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.25-4542227695927296/windows-arm/cli_windows_arm64.exe",
        hash: sha512("c8483184c71401b8dd8aff99e4fa5cefe0b927cc0cae5e872a023ca2628ed6e6d886f1884a307dab6e824c4cd4dbe01a36176135d72aebed717d48da15f1d401"),
        archive: "file",
        executable: "agy.exe",
      },
    },
  },
  devin: {
    version: "3000.16.16",
    builds: {
      "darwin-arm64": {
        url: "https://static.devin.ai/cli/3000.16.16/devin-3000.16.16-aarch64-apple-darwin.tar.gz",
        hash: sha256("67d056d3a49de614b63364651c0689ed740f70ec7a514cc81fba0821f49e8875"),
        archive: "tar.gz",
        executable: "bin/devin",
      },
      "darwin-x64": {
        url: "https://static.devin.ai/cli/3000.16.16/devin-3000.16.16-x86_64-apple-darwin.tar.gz",
        hash: sha256("f59e98fa3ab0c3544d528fc25bd62e3b7993bbbbd2eabce56fc833bec022059e"),
        archive: "tar.gz",
        executable: "bin/devin",
      },
      "linux-x64": {
        url: "https://static.devin.ai/cli/3000.16.16/devin-3000.16.16-x86_64-unknown-linux.tar.gz",
        hash: sha256("1cb9f1395caa1b430154fd8c9420d1f174d5b6a4fa211f472a4bfe957bc84c45"),
        archive: "tar.gz",
        executable: "bin/devin",
      },
      "linux-arm64": {
        url: "https://static.devin.ai/cli/3000.16.16/devin-3000.16.16-aarch64-unknown-linux.tar.gz",
        hash: sha256("bfec88bd4d63fc91531b56f18567d07bf6553e57685b24ee26a48457e0040939"),
        archive: "tar.gz",
        executable: "bin/devin",
      },
      "linux-x64-musl": {
        url: "https://static.devin.ai/cli/3000.16.16/devin-3000.16.16-x86_64-unknown-linux.tar.gz",
        hash: sha256("1cb9f1395caa1b430154fd8c9420d1f174d5b6a4fa211f472a4bfe957bc84c45"),
        archive: "tar.gz",
        executable: "bin/devin",
      },
      "linux-arm64-musl": {
        url: "https://static.devin.ai/cli/3000.16.16/devin-3000.16.16-aarch64-unknown-linux.tar.gz",
        hash: sha256("bfec88bd4d63fc91531b56f18567d07bf6553e57685b24ee26a48457e0040939"),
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
