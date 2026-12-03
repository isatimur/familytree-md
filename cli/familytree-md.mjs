#!/usr/bin/env node
// Entry point for `npx familytree-md`. A thin wrapper: the engine lives inside the
// skill folder, so a skill installed on its own carries the same CLI.
import { main } from '../skills/familytree-md/scripts/familytree-md.mjs';

main();
