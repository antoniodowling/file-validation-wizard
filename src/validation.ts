import { provenanceFor } from "./coverage";
import { parseEdi } from "./parsers/edi";
import { parseNacha } from "./parsers/nacha";
import { parseNachaReturns } from "./parsers/nacha-returns";
import { parseHuntingtonControlTotals } from "./parsers/huntington-control-totals";
import { parseHuntingtonAck } from "./parsers/huntington-ack";
import { parseCsvWire } from "./parsers/csv-wire";
import { parseBai2 } from "./parsers/bai2";
import { parseIso } from "./parsers/iso";
import type { FormatPack, ValidationRun } from "./types";
import { validateWithParser } from "./validation-engine";

// Direct validation for historical fixtures and tooling includes inactive parsers.
export function validateSource(fileName: string, source: string, pack: FormatPack): ValidationRun {
  return validateWithParser(fileName, source, pack, parseSource, provenanceFor);
}

function parseSource(source: string, pack: FormatPack) {
  return pack.parserKind === "ISO_XML" ? parseIso(source, pack)
    : pack.parserKind === "EDI_X12" ? parseEdi(source, pack)
    : pack.parserKind === "NACHA_FIXED" ? parseNacha(source, pack)
    : pack.parserKind === "NACHA_RETURN_FIXED" ? parseNachaReturns(source, pack)
    : pack.parserKind === "ACH_CONTROL_FIXED" ? parseHuntingtonControlTotals(source, pack)
    : pack.parserKind === "HUNTINGTON_ACK" ? parseHuntingtonAck(source, pack)
    : pack.parserKind === "BAI2" ? parseBai2(source, pack)
    : pack.parserKind === "CSV_WIRE" ? parseCsvWire(source, pack)
    : (() => { throw new Error("Unsupported parser kind."); })();
}
