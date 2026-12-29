import {Instruction} from "../emulation/instruction/instruction";
import {CPU} from "../emulation/cpu";
import {EncodedInstruction} from "./encoding";

import { MemoryDefinition } from "./assembler-memory-definition";

export class LineMap
{
    private mapping: Record<string, number> = {};

    public mapLine(address: number, line: number)
    {
        this.mapping[address] = line;
    }
    public getLineByAddress(address: number): number
    {
        return Object.entries(this.mapping).findLast(([key]) => Number(key) <= address)?.[1] as number;
    }
    public getAddressByLine(row: number): number
    {
        return Number(Object.keys(this.mapping).find((key) => this.mapping[key] === row));
    }
}

export class Program
{
    constructor(private _instructions: EncodedInstruction[],
                private _memoryDefinitions: MemoryDefinition[],
                private _lineMap: LineMap)
    {

    }

    get instructions(): EncodedInstruction[]
    {
        return this._instructions;
    }
    get memoryDefinitions(): MemoryDefinition[]
    {
        return this._memoryDefinitions;
    }
    public get lineMap(): LineMap
    {
        return this._lineMap;
    }

    public getInstructionByAddress(cpu: CPU, address: number): Instruction
    {
        return this.instructions[address].instantiate(cpu);
    }
}
