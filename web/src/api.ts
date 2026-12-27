// The shapes here mirror the structs and enums in server/src/chemistry.rs.

export interface Chemical {
  id: string;
  name: string;
  formula: string;
  color: string;
}

export type Effect =
  | { type: "bubbles"; gas: string }
  | { type: "heat"; degrees_celsius: number }
  | { type: "solid"; name: string; color: string };

export interface Reaction {
  equation: string | null;
  effects: Effect[];
  explanation: string;
}

async function read<T>(response: Response): Promise<T> {
  if (!response.ok) throw new Error(`The server answered ${response.status}`);
  return response.json();
}

export async function getChemicals(): Promise<Chemical[]> {
  return read(await fetch("/api/chemicals"));
}

export async function react(first: Chemical, second: Chemical): Promise<Reaction> {
  return read(
    await fetch("/api/react", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ first: first.id, second: second.id }),
    }),
  );
}
