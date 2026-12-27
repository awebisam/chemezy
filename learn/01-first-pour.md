# Step 1: First pour

You can pour two bottles into a beaker. A Rust server decides what happens, and
the browser shows it.

## Run it

You need [Rust](https://rustup.rs) and [Node.js](https://nodejs.org).

```bash
npm install --prefix web
npm run build --prefix web
cargo run
```

Open http://localhost:3000. Try copper sulfate with sodium hydroxide first.

## Read it in this order

1. `server/src/chemistry.rs` is the chemistry. Start here.
2. `server/src/main.rs` puts the chemistry on the web.
3. `web/src/main.ts` runs the game: which bottle was clicked, and what to say.
4. `web/src/beaker.ts` draws the effects. Skip it until you are curious.

## The Rust in this step

**A `struct` groups values that belong together.** `Chemical` has an id, a name,
a formula and a colour.

**An `enum` is one choice from a fixed list.** `ChemicalId` is one of four
bottles. Python would use a string here, and a typo would only show up when that
line ran. In Rust a typo does not compile.

**Enum variants can carry data.** `Effect::Heat` holds a temperature and
`Effect::Solid` holds a colour, so heat with a colour cannot exist.

**`match` must cover every case.** `react` has an answer for every pair of
bottles because the compiler refuses anything less.

**`Option` means "maybe nothing".** `equation` is `Some("...")` or `None`. Rust
has no `null`, so the type tells you when to check.

**`#[derive(...)]` writes code for you.** `Serialize` turns a struct into JSON,
and `Deserialize` turns JSON into a struct.

## Try this

1. Change copper sulfate's `color` in `SHELF`, then stop the server and run
   `cargo run` again.
2. Delete the `(HydrochloricAcid, CopperSulfate)` arm in `react` and run
   `cargo check`. Read the error: it names the pair you forgot. Put it back.
3. Add a fifth bottle, such as vinegar. Begin with `ChemicalId` and let the
   compiler tell you what is missing. The shelf in `web/src/lab.ts` needs a fifth
   place in both `WIDE` and `NARROW`.

Run `cargo test` to check your work.

## What is still missing

The equations are typed in by hand, and nothing checks that the atoms balance.
Step 2 teaches the server to count them.
