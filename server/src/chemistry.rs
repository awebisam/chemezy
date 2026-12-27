//! The chemistry itself. Nothing in this file knows about the web.

use serde::{Deserialize, Serialize};

/// The bottles on the shelf.
///
/// An enum is a type with a fixed list of possible values. A `ChemicalId` can
/// only ever be one of these four, so the rest of the code never has to handle
/// a misspelled chemical.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ChemicalId {
    HydrochloricAcid,
    SodiumHydroxide,
    SodiumBicarbonate,
    CopperSulfate,
}

/// What the game needs to know to draw and label a bottle.
///
/// All four are solutions of 1 mole per litre.
#[derive(Debug, Serialize)]
pub struct Chemical {
    pub id: ChemicalId,
    pub name: &'static str,
    pub formula: &'static str,
    pub color: &'static str,
}

pub const SHELF: [Chemical; 4] = [
    Chemical {
        id: ChemicalId::HydrochloricAcid,
        name: "Hydrochloric acid",
        formula: "HCl",
        color: "#b4d2d8",
    },
    Chemical {
        id: ChemicalId::SodiumHydroxide,
        name: "Sodium hydroxide",
        formula: "NaOH",
        color: "#b4d2d8",
    },
    Chemical {
        id: ChemicalId::SodiumBicarbonate,
        name: "Baking soda",
        formula: "NaHCO3",
        color: "#b4d2d8",
    },
    Chemical {
        id: ChemicalId::CopperSulfate,
        name: "Copper sulfate",
        formula: "CuSO4",
        color: "#2f8fdc",
    },
];

/// Something the player can see happen.
///
/// Each variant carries its own data: a gas has no temperature, and heat has
/// no colour.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum Effect {
    Bubbles {
        gas: &'static str,
    },
    Heat {
        degrees_celsius: f32,
    },
    Solid {
        name: &'static str,
        color: &'static str,
    },
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Reaction {
    /// `None` when the two chemicals leave each other alone.
    pub equation: Option<&'static str>,
    pub effects: Vec<Effect>,
    pub explanation: &'static str,
}

/// Mix equal amounts of two chemicals.
///
/// `match` must cover every possible pair. Delete one of the arms below and
/// the program will not compile until that pair has an answer again.
pub fn react(first: ChemicalId, second: ChemicalId) -> Reaction {
    use ChemicalId::*;

    match (first, second) {
        (HydrochloricAcid, SodiumBicarbonate) | (SodiumBicarbonate, HydrochloricAcid) => Reaction {
            equation: Some("HCl + NaHCO3 → NaCl + H2O + CO2"),
            effects: vec![Effect::Bubbles {
                gas: "carbon dioxide",
            }],
            explanation: "The acid breaks the baking soda apart. Carbon dioxide escapes as fizz and leaves salty water behind.",
        },

        (HydrochloricAcid, SodiumHydroxide) | (SodiumHydroxide, HydrochloricAcid) => Reaction {
            equation: Some("HCl + NaOH → NaCl + H2O"),
            effects: vec![Effect::Heat {
                degrees_celsius: 7.0,
            }],
            explanation: "An acid and a base cancel each other out. You are left with warm salty water.",
        },

        (CopperSulfate, SodiumHydroxide) | (SodiumHydroxide, CopperSulfate) => Reaction {
            equation: Some("CuSO4 + 2 NaOH → Cu(OH)2 + Na2SO4"),
            effects: vec![Effect::Solid {
                name: "copper hydroxide",
                color: "#4aa8e0",
            }],
            explanation: "Copper hydroxide does not dissolve in water, so it appears as a pale blue solid and sinks.",
        },

        (CopperSulfate, SodiumBicarbonate) | (SodiumBicarbonate, CopperSulfate) => Reaction {
            equation: Some("2 CuSO4 + 4 NaHCO3 → Cu2(OH)2CO3 + 2 Na2SO4 + 3 CO2 + H2O"),
            effects: vec![
                Effect::Bubbles {
                    gas: "carbon dioxide",
                },
                Effect::Solid {
                    name: "basic copper carbonate",
                    color: "#4fb8a4",
                },
            ],
            explanation: "Two things at once: carbon dioxide fizzes out while a blue-green solid forms. The same solid turns old copper roofs green.",
        },

        (SodiumHydroxide, SodiumBicarbonate) | (SodiumBicarbonate, SodiumHydroxide) => Reaction {
            equation: Some("NaOH + NaHCO3 → Na2CO3 + H2O"),
            effects: vec![],
            explanation: "This one is a secret. The baking soda turns into washing soda, but both are colourless, so there is nothing to see.",
        },

        (HydrochloricAcid, CopperSulfate) | (CopperSulfate, HydrochloricAcid) => Reaction {
            equation: None,
            effects: vec![],
            explanation: "They mix, but nothing new forms. The blue only looks paler because there is more water.",
        },

        // The same bottle twice.
        (HydrochloricAcid, HydrochloricAcid)
        | (SodiumHydroxide, SodiumHydroxide)
        | (SodiumBicarbonate, SodiumBicarbonate)
        | (CopperSulfate, CopperSulfate) => Reaction {
            equation: None,
            effects: vec![],
            explanation: "You poured the same thing twice, so now you have more of it.",
        },
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pouring_order_does_not_matter() {
        for a in &SHELF {
            for b in &SHELF {
                assert_eq!(react(a.id, b.id), react(b.id, a.id));
            }
        }
    }

    #[test]
    fn acid_and_baking_soda_fizz() {
        let reaction = react(ChemicalId::HydrochloricAcid, ChemicalId::SodiumBicarbonate);
        assert_eq!(
            reaction.effects,
            vec![Effect::Bubbles {
                gas: "carbon dioxide"
            }]
        );
    }

    #[test]
    fn the_same_bottle_twice_does_nothing() {
        for chemical in &SHELF {
            assert_eq!(react(chemical.id, chemical.id).equation, None);
        }
    }
}
