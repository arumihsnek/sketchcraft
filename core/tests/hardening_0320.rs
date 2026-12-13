//! Hardening for 0.3.20.

use serde_json::{json, Value};
use sketchcraft::Engine;

fn ok(e: &mut Engine, cmd: Value) -> Value {
    let r = e.exec_json(&cmd.to_string());
    assert_eq!(r["ok"], true, "{cmd} -> {r}");
    r
}

/// Undo takes back what a step made but not the id counter: an id an agent was handed for something Undo took away must
/// never name something else that is made later.
#[test]
fn undo_keeps_the_id_counter_so_an_id_is_never_handed_out_twice() {
    let mut e = Engine::new();
    let first = ok(&mut e, json!({"cmd": "rect", "from": [0, 0, 0], "to": [1, 1, 0]}))["face"].as_u64().unwrap();
    ok(&mut e, json!({"cmd": "undo"}));
    assert!(e.model.faces.is_empty());
    let again = ok(&mut e, json!({"cmd": "rect", "from": [0, 0, 0], "to": [1, 1, 0]}))["face"].as_u64().unwrap();
    assert!(again > first, "{again} was handed out after {first}");
    // Undo itself leaves the counter where it was
    let before = e.model.next_id;
    ok(&mut e, json!({"cmd": "undo"}));
    assert_eq!(e.model.next_id, before);
}
