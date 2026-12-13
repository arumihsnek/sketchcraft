//! PBR sets (#44): roughness, metalness and normal maps on a material, kept in the file, handed to glTF and read by the
//! path tracer. The pictures are a CC0 ambientCG set (tests/fixtures/pbr, see its README).

use base64::Engine as _;
use serde_json::{json, Value};
use sketchcraft::Engine;

const SIDE: u32 = 48;
/// Write the renders here (as PNG) to look at them: `PBR_SAMPLE_DIR=/some/folder cargo test --test pbr_maps`.
const SAMPLE_DIR_ENV: &str = "PBR_SAMPLE_DIR";

fn run(e: &mut Engine, v: Value) -> Value {
    let r = e.exec_json(&v.to_string());
    assert_eq!(r["ok"], true, "{v} -> {r}");
    r
}

fn fixture(name: &str, mime: &str) -> String {
    let bytes = std::fs::read(format!("{}/tests/fixtures/pbr/{name}", env!("CARGO_MANIFEST_DIR"))).unwrap();
    format!("data:{mime};base64,{}", base64::engine::general_purpose::STANDARD.encode(bytes))
}

/// A one-colour PNG data URL.
fn flat(rgb: [u8; 3]) -> String {
    let img = image::RgbImage::from_pixel(8, 8, image::Rgb(rgb));
    let mut png = Vec::new();
    img.write_to(&mut std::io::Cursor::new(&mut png), image::ImageFormat::Png).unwrap();
    format!("data:image/png;base64,{}", base64::engine::general_purpose::STANDARD.encode(png))
}

/// A 2 x 2 x 0.5 slab with the brick set's colour picture on it (one tile a metre).
fn slab_with_bricks() -> Engine {
    let mut e = Engine::new();
    let g = run(&mut e, json!({"cmd":"begin_group","name":"Slab"}))["group"].as_u64().unwrap();
    let f = run(&mut e, json!({"cmd":"rect","from":[-1,-1,0],"to":[1,1,0]}))["face"].as_u64().unwrap();
    let up = e.model.normal(f as _).z > 0.0;
    run(&mut e, json!({"cmd":"pushpull","face":f,"distance": if up { 0.5 } else { -0.5 }}));
    run(&mut e, json!({"cmd":"end_group"}));
    run(&mut e, json!({"cmd":"texture","name":"Bricks","data":fixture("bricks_color.jpg", "image/jpeg"),"width":1.0,"height":1.0}));
    run(&mut e, json!({"cmd":"paint","ids":[g],"material":"Bricks"}));
    e
}

fn shoot(e: &mut Engine, eye: [f64; 3], sun: (f64, f64)) -> image::RgbImage {
    let r = run(e, json!({"cmd":"photoreal","width":SIDE,"height":SIDE,"samples":24,"denoise":false,"camera":{"eye":eye,"target":[0,0,0.5],"fov":30},"sun_azimuth":sun.0,"sun_altitude":sun.1}));
    let b64 = r["data"].as_str().unwrap().strip_prefix("data:image/png;base64,").unwrap();
    image::load_from_memory(&base64::engine::general_purpose::STANDARD.decode(b64).unwrap()).unwrap().to_rgb8()
}

fn lum(p: &image::Rgb<u8>) -> f32 {
    0.2126 * p[0] as f32 + 0.7152 * p[1] as f32 + 0.0722 * p[2] as f32
}

fn mean_abs_diff(a: &image::RgbImage, b: &image::RgbImage) -> f32 {
    a.pixels().zip(b.pixels()).map(|(p, q)| (lum(p) - lum(q)).abs()).sum::<f32>() / (SIDE * SIDE) as f32
}

fn brightest(img: &image::RgbImage) -> f32 {
    img.pixels().map(lum).fold(0.0, f32::max)
}

fn save(name: &str, img: &image::RgbImage) {
    if let Ok(dir) = std::env::var(SAMPLE_DIR_ENV) {
        let big = image::imageops::resize(img, SIDE * 8, SIDE * 8, image::imageops::FilterType::Nearest);
        big.save(std::path::Path::new(&dir).join(format!("{name}.png"))).unwrap();
    }
}

#[test]
fn maps_are_checked_kept_and_cleared() {
    let mut e = slab_with_bricks();
    run(&mut e, json!({"cmd":"material","name":"Bricks","roughness_map":fixture("bricks_roughness.jpg", "image/jpeg"),"normal_map":fixture("bricks_normal.jpg", "image/jpeg"),"normal_strength":9.0}));
    let m = e.model.materials["Bricks"].maps.clone().unwrap();
    assert!(m.roughness.is_some() && m.normal.is_some() && m.metalness.is_none());
    assert_eq!(m.normal_strength, sketchcraft::model::MAX_NORMAL_STRENGTH, "the strength is held to its range");

    // the file keeps them, and a file from before them opens unchanged
    let text = serde_json::to_string(&e.model).unwrap();
    let back: sketchcraft::model::Model = serde_json::from_str(&text).unwrap();
    assert_eq!(back.materials["Bricks"].maps, Some(m));
    let mut old = serde_json::to_value(&e.model).unwrap();
    old["materials"]["Bricks"].as_object_mut().unwrap().remove("maps");
    let old: sketchcraft::model::Model = serde_json::from_value(old).unwrap();
    assert!(old.materials["Bricks"].maps.is_none() && old.materials["Bricks"].texture.is_some());

    // an older build would drop them on save, so the file says it needs them (and one with none doesn't)
    assert!(sketchcraft::format::to_string(&e.model).unwrap().contains("\"material_maps\""));
    assert!(!sketchcraft::format::to_string(&slab_with_bricks().model).unwrap().contains("material_maps"));

    // something that isn't a picture is refused, and nothing changes
    let bad = e.exec_json(&json!({"cmd":"material","name":"Bricks","metalness_map":"data:image/png;base64,AAAA"}).to_string());
    assert_eq!(bad["ok"], false);
    assert!(e.model.materials["Bricks"].maps.as_ref().unwrap().metalness.is_none());

    // "" takes a map off; with none left the material has no maps at all
    run(&mut e, json!({"cmd":"material","name":"Bricks","roughness_map":"","normal_map":""}));
    assert!(e.model.materials["Bricks"].maps.is_none());

    // a strength alone doesn't make maps; a plain-colour material can't hold maps (there is no picture to lay them by)
    run(&mut e, json!({"cmd":"material","name":"Bricks","normal_strength":2.0}));
    assert!(e.model.materials["Bricks"].maps.is_none());
    run(&mut e, json!({"cmd":"material","name":"Plain","color":[0.5,0.5,0.5]}));
    let r = e.exec_json(&json!({"cmd":"material","name":"Plain","normal_map":fixture("bricks_normal.jpg", "image/jpeg")}).to_string());
    assert_eq!(r["ok"], false);
}

#[test]
fn a_plugin_may_set_maps_as_it_may_set_a_material() {
    let mut e = slab_with_bricks();
    let v = json!({"cmd":"material","name":"Bricks","roughness_map":fixture("bricks_roughness.jpg", "image/jpeg")});
    let r = e.exec_value_as(&sketchcraft::policy::Caller::Plugin, v);
    assert_eq!(r["ok"], true, "{r}");
    assert!(e.model.materials["Bricks"].maps.is_some());
}

#[test]
fn roughness_decides_how_sharp_the_sun_shows_in_the_surface() {
    // the camera stands where the sun's mirror image is (the slab's top is flat)
    let sun = (200.0, 40.0);
    let s = sketchcraft::pt::sun_dir(sun.0, sun.1);
    let eye = [-s.x * 12.0, -s.y * 12.0, s.z * 12.0 + 0.5];
    let mut e = slab_with_bricks();
    run(&mut e, json!({"cmd":"material","name":"Bricks","roughness":0.05}));
    let glossy = shoot(&mut e, eye, sun);
    run(&mut e, json!({"cmd":"material","name":"Bricks","roughness":0.95}));
    let matte = shoot(&mut e, eye, sun);
    // the same, from pictures: black is mirror-smooth, white is matte, and the material has no number of its own
    run(&mut e, json!({"cmd":"material","name":"Bricks","roughness":0.0}));
    let mut e2 = slab_with_bricks();
    run(&mut e2, json!({"cmd":"material","name":"Bricks","roughness_map":flat([0, 0, 0])}));
    let glossy_map = shoot(&mut e2, eye, sun);
    run(&mut e2, json!({"cmd":"material","name":"Bricks","roughness_map":flat([255, 255, 255])}));
    let matte_map = shoot(&mut e2, eye, sun);
    for (name, img) in [("roughness_low", &glossy), ("roughness_high", &matte), ("roughness_map_black", &glossy_map), ("roughness_map_white", &matte_map)] {
        save(name, img);
    }
    assert!(brightest(&glossy) > 1.4 * brightest(&matte), "the sun's highlight: {} against {}", brightest(&glossy), brightest(&matte));
    assert!(brightest(&glossy_map) > 1.4 * brightest(&matte_map), "from pictures: {} against {}", brightest(&glossy_map), brightest(&matte_map));
    assert!(brightest(&matte) > 20.0, "not black");
}

#[test]
fn a_normal_map_changes_the_shading_and_a_flat_one_does_not() {
    // low sun across the slab, so every bump throws light and shade
    let sun = (60.0, 22.0);
    let eye = [0.0, -6.0, 6.0];
    let mut e = slab_with_bricks();
    let plain = shoot(&mut e, eye, sun);
    // a normal picture that is flat everywhere ((128, 128, 255) is straight out of the surface)
    run(&mut e, json!({"cmd":"material","name":"Bricks","normal_map":flat([128, 128, 255])}));
    let flat_map = shoot(&mut e, eye, sun);
    run(&mut e, json!({"cmd":"material","name":"Bricks","normal_map":fixture("bricks_normal.jpg", "image/jpeg")}));
    let bumpy = shoot(&mut e, eye, sun);
    run(&mut e, json!({"cmd":"material","name":"Bricks","normal_strength":0.0}));
    let off = shoot(&mut e, eye, sun);
    for (name, img) in [("normal_none", &plain), ("normal_flat", &flat_map), ("normal_bricks", &bumpy)] {
        save(name, img);
    }
    let (noise, change) = (mean_abs_diff(&plain, &flat_map), mean_abs_diff(&plain, &bumpy));
    assert!(change > 1.0 && change > 10.0 * noise, "the bricks' normals change the shading ({change}) well beyond the render's own noise ({noise})");
    assert!(mean_abs_diff(&plain, &off) < 0.3 * change, "strength 0 is no bumps");
}

#[test]
fn glb_carries_the_maps() {
    let mut e = slab_with_bricks();
    run(&mut e, json!({"cmd":"material","name":"Bricks","roughness_map":fixture("bricks_roughness.jpg", "image/jpeg"),"normal_map":fixture("bricks_normal.jpg", "image/jpeg"),"normal_strength":1.5}));
    let path = std::env::temp_dir().join(format!("pbr-{}.glb", std::process::id()));
    sketchcraft::export::write_glb(&e.model, path.to_str().unwrap()).unwrap();
    let bytes = std::fs::read(&path).unwrap();
    let _ = std::fs::remove_file(&path);
    let json_len = u32::from_le_bytes(bytes[12..16].try_into().unwrap()) as usize;
    let doc: Value = serde_json::from_slice(&bytes[20..20 + json_len]).unwrap();
    let mat = doc["materials"].as_array().unwrap().iter().find(|m| m["pbrMetallicRoughness"]["baseColorTexture"].is_object()).expect("the brick material");
    assert!(mat["pbrMetallicRoughness"]["metallicRoughnessTexture"].is_object(), "{mat}");
    assert_eq!(mat["pbrMetallicRoughness"]["roughnessFactor"], 1.0, "a picture alone sets the roughness");
    assert_eq!(mat["pbrMetallicRoughness"]["metallicFactor"], 0.0, "no metalness picture: its own number");
    assert_eq!(mat["normalTexture"]["scale"], 1.5);
    assert_eq!(doc["images"].as_array().unwrap().len(), 3);
}
