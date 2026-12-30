import { Assembler } from "../src/app/assembly/assembler";
import { LineMap, Program } from "../src/app/assembly/program";
import { CPU } from "../src/app/emulation/cpu";
import { MemoryBlock } from "../src/app/emulation/memory-block";

describe("LineMap", () => {
  let lineMap: LineMap;

  beforeEach(() => {
    lineMap = new LineMap();
    lineMap.mapLine(0, 3);
    lineMap.mapLine(1, 5);
    lineMap.mapLine(10, 20);
  });

  it("Finds the line of an address, or of the closest address before it", () => {
    expect(lineMap.getLineByAddress(1)).toBe(5);
    expect(lineMap.getLineByAddress(9)).toBe(5);
    expect(lineMap.getLineByAddress(10)).toBe(20);
    expect(lineMap.getLineByAddress(99)).toBe(20);
  });

  it("Finds the address of a line", () => {
    expect(lineMap.getAddressByLine(3)).toBe(0);
    expect(lineMap.getAddressByLine(20)).toBe(10);
    expect(lineMap.getAddressByLine(4)).toBeNaN();
  });
});

describe("CPU", () => {
  const SOURCE = [
    "section .text",
    "first:",
    "MOV EAX, 1",
    ".next:",
    "ADD EAX, 2",
    "JMP second",
    "MOV EAX, 100",
    "second:",
    ".next:",
    "ADD EAX, 4",
    "CMP EAX, 11",
    "JNE .next",
  ].join("\n");

  function createCpu(): CPU {
    const program: Program = new Assembler().assemble(SOURCE);
    return new CPU(program, new MemoryBlock(256));
  }

  it("Keeps local labels with the same name apart", () => {
    const cpu = createCpu();
    cpu.runSync();
    expect(cpu.getRegisterByName("EAX").getValue()).toBe(11);
  });

  it("Stops on a breakpoint, and goes on from it", () => {
    const cpu = createCpu();
    // Row 5 is the jump; row 0 has no instruction and is ignored
    cpu.breakpoints = [0, 5];

    cpu.runSync();
    expect(cpu.activeLine).toBe(5);
    expect(cpu.getRegisterByName("EAX").getValue()).toBe(3);

    cpu.runSync();
    expect(cpu.isFinished()).toBe(true);
    expect(cpu.getRegisterByName("EAX").getValue()).toBe(11);
  });

  it("Stops on every round of a loop", () => {
    const cpu = createCpu();
    cpu.breakpoints = [9];
    const values: number[] = [];

    for (let i = 0; i < 2; i++) {
      cpu.runSync();
      expect(cpu.activeLine).toBe(9);
      values.push(cpu.getRegisterByName("EAX").getValue());
    }
    expect(values).toEqual([3, 7]);

    cpu.runSync();
    expect(cpu.isFinished()).toBe(true);
  });

  it("Stops on the next breakpoint after the current one is removed", () => {
    const cpu = createCpu();
    cpu.breakpoints = [2, 5];
    cpu.runSync();
    expect(cpu.activeLine).toBe(2);

    cpu.breakpoints = [5];
    cpu.runSync();
    expect(cpu.activeLine).toBe(5);
  });

  it("Stops on the first line again after a reset", () => {
    const cpu = createCpu();
    cpu.breakpoints = [2];
    cpu.runSync();
    expect(cpu.eip).toBe(0);

    cpu.halt();
    cpu.reset();
    cpu.runSync();
    expect(cpu.eip).toBe(0);
  });

  it("Steps through a breakpoint without an extra step", () => {
    const cpu = createCpu();
    cpu.breakpoints = [4, 5];
    cpu.step();
    expect(cpu.activeLine).toBe(4);
    cpu.step();
    expect(cpu.activeLine).toBe(5);

    cpu.runSync();
    expect(cpu.isFinished()).toBe(true);
  });

  it("Finds registers by index", () => {
    const cpu = createCpu();
    cpu.getRegisterByName("EBX").setValue(258);
    expect(cpu.getRegisterByIndex(24).getValue()).toBe(258);
    expect(cpu.getRegisterByIndex(27).getValue()).toBe(2);
  });
});
