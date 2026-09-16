#!/usr/bin/env node
import { argv } from "node:process";
import { initCommand } from "@/commands/initCommand.js";
import { syncCommand } from "@/commands/syncCommand.js";
import { CommandFunc } from "@/types/CommandFunc.js";
import { refreshTokenMiddleWare } from "@/middleware/authMiddleware.js";
import { parseArgs } from "node:util";
import { statusCommand } from "@/commands/statusCommand.js";
import type { Flags } from "@/types/Flags.js";
import { validateFormat } from "@/util/validateInput.js";
import path from "node:path";
import { modifyConfig } from "@/util/initConfig.js";
import fs from "node:fs";

const { values, positionals } = parseArgs({
    args: argv.slice(2),
    options: {
        format: { type: "string", default: "mp3" },
        "dry-run": { type: "boolean", default: false },
        verbose: { type: "boolean", default: false, short: "v" },
        force: { type: "boolean", default: false, short: "f" },
        manual: { type: "boolean", default: false }, // only has effect in init command.
    },
    allowPositionals: true,
});

validateFormat(values.format);
const setPathCommand: CommandFunc = async (_flags, ...args) => {
    const _path = args[0];
    if (!_path || _path.trim() === "")
        return console.log("path cannot be empty");
    let stat;
    try {
        stat = fs.statSync(_path);
    } catch {
        return console.log("path is not a directory");
    }
    if (!stat.isDirectory()) {
        return console.log("path is not a directory");
    }
    await modifyConfig({ default_path: path.join(_path) });
};
function helpCommand() {
    console.log(
        "\n-help:\tYou already got there, Good Job 😀.",
        "\n-init:\tYou need to do the 'init' command first and get your CLIENT_ID,CLIENT_SECRET From google,\n\tThen continue with google for your authentication to get your access and refresh tokens.",
        "\n-sync:\tYou can use the sync command to show your playlists and chose what to sync.",
        "\n-status:\tYou use the status command to check if your local music needs to be synced or not.",
    );
}

const commandReg: Record<string, CommandFunc> = {
    help: helpCommand,
    init: initCommand,
    sync: refreshTokenMiddleWare<typeof syncCommand>(syncCommand),
    status: refreshTokenMiddleWare(statusCommand),
    "set-path": setPathCommand,
};

function main() {
    if (positionals.length === 0) {
        console.log("try to type 'ytsync help'");
        return;
    }
    if (!(positionals[0] in commandReg)) {
        console.log("UNKNOWN COMMAND");
        return;
    }
    try {
        commandReg[positionals[0]](values as Flags, ...positionals.slice(1));
    } catch (error) {
        console.error(error);
    }
}
main();
