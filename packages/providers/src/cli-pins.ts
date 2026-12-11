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
    version: "0.177.3",
    builds: {
      "darwin-arm64": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.177.3/codex-package-aarch64-apple-darwin.tar.gz",
        hash: sha256("5cd7fc4752b7f9043fcbbf006ebe3bc733c7171ee5cdbf116fd43df1949b9736"),
        archive: "tar.gz",
        executable: "bin/codex",
      },
      "darwin-x64": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.177.3/codex-package-x86_64-apple-darwin.tar.gz",
        hash: sha256("40db519595fe38ed193029cbb00d49234d612f4a661cb53e6678db6d4e93a389"),
        archive: "tar.gz",
        executable: "bin/codex",
      },
      "linux-x64": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.177.3/codex-package-x86_64-unknown-linux-musl.tar.gz",
        hash: sha256("385ad23ba6e5c83fecd3dba8e01f03b1aa3f86d183e0828a0e7af8699f0db850"),
        archive: "tar.gz",
        executable: "bin/codex",
      },
      "linux-x64-musl": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.177.3/codex-package-x86_64-unknown-linux-musl.tar.gz",
        hash: sha256("385ad23ba6e5c83fecd3dba8e01f03b1aa3f86d183e0828a0e7af8699f0db850"),
        archive: "tar.gz",
        executable: "bin/codex",
      },
      "linux-arm64": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.177.3/codex-package-aarch64-unknown-linux-musl.tar.gz",
        hash: sha256("a2cc80cb84f729216d0c52304acb358cde6f0899b15306bbc81e995ecee55002"),
        archive: "tar.gz",
        executable: "bin/codex",
      },
      "linux-arm64-musl": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.177.3/codex-package-aarch64-unknown-linux-musl.tar.gz",
        hash: sha256("a2cc80cb84f729216d0c52304acb358cde6f0899b15306bbc81e995ecee55002"),
        archive: "tar.gz",
        executable: "bin/codex",
      },
      "win32-x64": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.177.3/codex-package-x86_64-pc-windows-msvc.tar.gz",
        hash: sha256("e3998128143b607e284d83064d700ed927c6993615d0124207054b93928a64db"),
        archive: "tar.gz",
        executable: "bin/codex.exe",
      },
      "win32-arm64": {
        url: "https://github.com/openai/codex/releases/download/rust-v0.177.3/codex-package-aarch64-pc-windows-msvc.tar.gz",
        hash: sha256("1c18df80213e31280a230e0e99025e48bc4036d7c26d1a25043cb8626855ba9c"),
        archive: "tar.gz",
        executable: "bin/codex.exe",
      },
    },
  },
  cursor: {
    version: "2026.12.10-bbb5732",
    builds: {
      "darwin-arm64": {
        url: "https://downloads.cursor.com/lab/2026.12.10-bbb5732/darwin/arm64/agent-cli-package.tar.gz",
        hash: sha256("cf50ffd75dd14682be97ccb03c7482c683afeab02b482fb9cee70cfb5602637f"),
        archive: "tar.gz",
        strip: 1,
        executable: "cursor-agent",
      },
      "darwin-x64": {
        url: "https://downloads.cursor.com/lab/2026.12.10-bbb5732/darwin/x64/agent-cli-package.tar.gz",
        hash: sha256("3a872d61bac269dac38c68c37ab735d2a496ceced73423b6407f690b3a6af95d"),
        archive: "tar.gz",
        strip: 1,
        executable: "cursor-agent",
      },
      "linux-x64": {
        url: "https://downloads.cursor.com/lab/2026.12.10-bbb5732/linux/x64/agent-cli-package.tar.gz",
        hash: sha256("05cc4609d415b89d2ef087739d98c08c1cef8e01f96ffaf8ead766bab7794df5"),
        archive: "tar.gz",
        strip: 1,
        executable: "cursor-agent",
      },
      "linux-arm64": {
        url: "https://downloads.cursor.com/lab/2026.12.10-bbb5732/linux/arm64/agent-cli-package.tar.gz",
        hash: sha256("867102a8c063f1dff9333c443eb7f04a4c3a446bae9a4f03227d63afa70395cc"),
        archive: "tar.gz",
        strip: 1,
        executable: "cursor-agent",
      },
      "win32-x64": {
        url: "https://downloads.cursor.com/lab/2026.12.10-bbb5732/windows/x64/agent-cli-package.zip",
        hash: sha256("08e09455787ce33d6acde2095e7ebb6f815f0c46028cb99c97c5a9a59da1e39d"),
        archive: "zip",
        strip: 1,
        executable: "node.exe",
        launch: ["index.js"],
      },
      "win32-arm64": {
        url: "https://downloads.cursor.com/lab/2026.12.10-bbb5732/windows/arm64/agent-cli-package.zip",
        hash: sha256("0e29c5030c7151e4835ab76a763731d46bdebf6f3589967f13db59fe119977b6"),
        archive: "zip",
        strip: 1,
        executable: "node.exe",
        launch: ["index.js"],
      },
    },
  },
  opencode: {
    version: "2.5.1",
    builds: {
      "darwin-arm64": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.5.1/opencode-darwin-arm64.zip",
        hash: sha256("f24bb17c7176a9064827b5098d953583aed4df89b01432ae99abfe3e6068e5ca"),
        archive: "zip",
        executable: "opencode",
      },
      "darwin-x64": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.5.1/opencode-darwin-x64.zip",
        hash: sha256("efc0f085c91830c1de26c9022b1e0f4e620695a66f0ff4dc6070afa0236d14a2"),
        archive: "zip",
        executable: "opencode",
      },
      "linux-x64": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.5.1/opencode-linux-x64.tar.gz",
        hash: sha256("44fb9fb3de611c98ea42a1f5b5fc016952044f69afafd392b86f867b64291def"),
        archive: "tar.gz",
        executable: "opencode",
      },
      "linux-arm64": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.5.1/opencode-linux-arm64.tar.gz",
        hash: sha256("6afc1b953127381518082622e338aec53d4f11f4840d99c3123e3b8845f23372"),
        archive: "tar.gz",
        executable: "opencode",
      },
      "linux-x64-musl": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.5.1/opencode-linux-x64-musl.tar.gz",
        hash: sha256("f63eb18f629813fa5a79585c054964bbb85d28423a70ca2602d1949b43c16ed2"),
        archive: "tar.gz",
        executable: "opencode",
      },
      "linux-arm64-musl": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.5.1/opencode-linux-arm64-musl.tar.gz",
        hash: sha256("befa94dd732dbb13cfc10c01bb5c84cba25885ee82b4fa8edf656d6958ff96d7"),
        archive: "tar.gz",
        executable: "opencode",
      },
      "win32-x64": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.5.1/opencode-windows-x64.zip",
        hash: sha256("0072544b2a8bc9c8abbd866c7989bf41e70e8ff003b077acec8edbe63e7fe430"),
        archive: "zip",
        executable: "opencode.exe",
      },
      "win32-arm64": {
        url: "https://github.com/anomalyco/opencode/releases/download/v2.5.1/opencode-windows-arm64.zip",
        hash: sha256("a541edc0d6fd12d8ce5c3c768edbbeb92810dc0bb7b56e44b7909a2f3b8f759c"),
        archive: "zip",
        executable: "opencode.exe",
      },
    },
  },
  grok: {
    version: "1.0.106",
    builds: {
      "darwin-arm64": {
        url: "https://x.ai/cli/grok-1.0.106-macos-aarch64",
        hash: sha256("3ee7ba24e3c1b8252882d5ccd4e30c3b0d0c245527266f81447a1ba20e80ae42"),
        archive: "file",
        executable: "grok",
      },
      "darwin-x64": {
        url: "https://x.ai/cli/grok-1.0.106-macos-x86_64",
        hash: sha256("2dfc822e957803ccd70e5836fb74fef2b79f3aba4f232f333a6bfae631581644"),
        archive: "file",
        executable: "grok",
      },
      "linux-x64": {
        url: "https://x.ai/cli/grok-1.0.106-linux-x86_64",
        hash: sha256("73e6e0dcb737e85ead1f463073fae12662262493e4bbc4df5368042ae0bfa1cd"),
        archive: "file",
        executable: "grok",
      },
      "linux-arm64": {
        url: "https://x.ai/cli/grok-1.0.106-linux-aarch64",
        hash: sha256("235612a56544557bef8cac1b4384a1c17e817df857e640f3f945a2d848fdec13"),
        archive: "file",
        executable: "grok",
      },
      "win32-x64": {
        url: "https://x.ai/cli/grok-1.0.106-windows-x86_64.exe",
        hash: sha256("80d2bde377c06d205cabf823505a0f603321c3f1b5c19d728bba7d3ea39fd206"),
        archive: "file",
        executable: "grok.exe",
      },
      "win32-arm64": {
        url: "https://x.ai/cli/grok-1.0.106-windows-aarch64.exe",
        hash: sha256("5a392dcdf30d6f3558add9a90a112f19744a8758d6785a2f161fc531b7205ed9"),
        archive: "file",
        executable: "grok.exe",
      },
    },
  },
  antigravity: {
    version: "1.5.29",
    builds: {
      "darwin-arm64": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.29-4984632496750592/darwin-arm/cli_mac_arm64.tar.gz",
        hash: sha512("262f2eaadd97abf27d27a313240c83a05179ea1904c85ab9454d8c0da13ec4ff5dc40d7d1e0ce7ea158805c8c1c5c6ac57b57361199d11f4ece618b23da590b5"),
        archive: "tar.gz",
        executable: "antigravity",
      },
      "darwin-x64": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.29-4984632496750592/darwin-x64/cli_mac_x64.tar.gz",
        hash: sha512("38520edc21bed0e0a5828511ce40f858beb50b23f042dd11bbae03d6d912d4aa30dea6eba9101e02ad005c8c2d66700d4b6b1229cf9a11271ef8756947e9a763"),
        archive: "tar.gz",
        executable: "antigravity",
      },
      "linux-x64": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.29-4984632496750592/linux-x64/cli_linux_x64.tar.gz",
        hash: sha512("c1a8daa2fba8a7e03d2281c524bf48ff8f76d83d8f91b8dda24d9638b913eed3c98a83bc7b2d3e46ca285ce908bc363ac0d04332a37b53ffa24bab989f892c26"),
        archive: "tar.gz",
        executable: "antigravity",
      },
      "linux-arm64": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.29-4984632496750592/linux-arm/cli_linux_arm64.tar.gz",
        hash: sha512("040fbdca9f8baac95744e03d5861229745861d694ef59c5c52d24b9fc430e31f99f3a355debac8692dde8a9f260e2a85842c9611d0df4dc52cf92149b3ec1b3b"),
        archive: "tar.gz",
        executable: "antigravity",
      },
      "linux-x64-musl": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.29-4984632496750592/linux-x64-musl/cli_linux_x64_musl.tar.gz",
        hash: sha512("9403e80f790b83fd9055165ad0f9f2171a993ccb73d21faf2de96a2d89756a8d7b6b7999df1d3c828da4807f1f5c463ed51662d99dfa9b890afd4e80a5f4cb4a"),
        archive: "tar.gz",
        executable: "antigravity",
      },
      "linux-arm64-musl": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.29-4984632496750592/linux-arm-musl/cli_linux_arm64_musl.tar.gz",
        hash: sha512("d8e585008d92079ada5af8a2d6a19f3a2c58455232ff942c8f085bb80adcd5124f6e9414cc09d7267cbcd7b5d42ab5f863b799fac1985bade9da0bf473f96a62"),
        archive: "tar.gz",
        executable: "antigravity",
      },
      "win32-x64": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.29-4984632496750592/windows-x64/cli_windows_x64.exe",
        hash: sha512("63eefc00e67f8ccde8a0d24abcb1af4a6ebb275f81391ffd2d6393f67048e5368b4bcfa3fcf8eeb73ab219a8ca4ac03fc56eae12ac1154f2507805cc9a0bd4ab"),
        archive: "file",
        executable: "agy.exe",
      },
      "win32-arm64": {
        url: "https://storage.googleapis.com/antigravity-public/antigravity-cli/1.5.29-4984632496750592/windows-arm/cli_windows_arm64.exe",
        hash: sha512("d52c46048399dd3f880ecadf9667b716ceb45086055fde6c6079cedacdcd75b4b7ec17169ea721a07957c298a5fb6b2e59e8c88d368c5807a89f0ecba962c1b6"),
        archive: "file",
        executable: "agy.exe",
      },
    },
  },
  devin: {
    version: "3000.17.16",
    builds: {
      "darwin-arm64": {
        url: "https://static.devin.ai/cli/3000.17.16/devin-3000.17.16-aarch64-apple-darwin.tar.gz",
        hash: sha256("0aba8924136a5c7ed5eb88b7ea8961e10433061a4e8b4aa6bf8cf9dba2caa54f"),
        archive: "tar.gz",
        executable: "bin/devin",
      },
      "darwin-x64": {
        url: "https://static.devin.ai/cli/3000.17.16/devin-3000.17.16-x86_64-apple-darwin.tar.gz",
        hash: sha256("dd48025245de332a6b41798ce92229fa1ac19c788286f10ab77f6d1c48b24c35"),
        archive: "tar.gz",
        executable: "bin/devin",
      },
      "linux-x64": {
        url: "https://static.devin.ai/cli/3000.17.16/devin-3000.17.16-x86_64-unknown-linux.tar.gz",
        hash: sha256("5cba0c2d804949ef864fc6933efd61fddfd0b413fbc4d66e8c9a966895f6b9f1"),
        archive: "tar.gz",
        executable: "bin/devin",
      },
      "linux-arm64": {
        url: "https://static.devin.ai/cli/3000.17.16/devin-3000.17.16-aarch64-unknown-linux.tar.gz",
        hash: sha256("1e79ca5f3ecb7d122c701d26d5dfd61fa43d1d5e831e83c6726c5e2a0f997cde"),
        archive: "tar.gz",
        executable: "bin/devin",
      },
      "linux-x64-musl": {
        url: "https://static.devin.ai/cli/3000.17.16/devin-3000.17.16-x86_64-unknown-linux.tar.gz",
        hash: sha256("5cba0c2d804949ef864fc6933efd61fddfd0b413fbc4d66e8c9a966895f6b9f1"),
        archive: "tar.gz",
        executable: "bin/devin",
      },
      "linux-arm64-musl": {
        url: "https://static.devin.ai/cli/3000.17.16/devin-3000.17.16-aarch64-unknown-linux.tar.gz",
        hash: sha256("1e79ca5f3ecb7d122c701d26d5dfd61fa43d1d5e831e83c6726c5e2a0f997cde"),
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
