//! What the window calls (app/src/viewmath.ts). The page owns the memory past `__heap_base`: it writes the numbers there,
//! passes where they are, and reads the answer from the room it set aside. All numbers are f64, points three in a row.

use crate::{curve, opening};
use glam::DVec3;

/// The curve through `n` points at `pts` (cleaned in place) into `out`, which has room for `room` points. How many points
/// it wrote; with too few points for a curve, how many cleaned ones there are at `pts`, as a negative number.
///
/// # Safety
/// `pts` holds `n` points and `out` has room for `room`, apart from each other.
#[no_mangle]
pub unsafe extern "C" fn spline(pts: *mut DVec3, n: usize, closed: u32, segments: usize, out: *mut DVec3, room: usize) -> i32 {
    let pts = std::slice::from_raw_parts_mut(pts, n);
    let closed = closed != 0;
    let n = curve::clean(pts, closed);
    if curve::spans(n, closed) == 0 {
        return -(n as i32);
    }
    let out = std::slice::from_raw_parts_mut(out, room);
    let mut k = 0;
    curve::spline(pts.get(..n).unwrap_or_default(), closed, segments, |p| {
        if let Some(o) = out.get_mut(k) {
            *o = p;
            k += 1;
        }
    });
    k as i32
}

/// Where an opening goes on the face whose `n` corners are at `outer`. `given`: the face's normal, the click, and (width,
/// height, sill), three numbers each. 0: its four corners are at `out`. 1: not a wall; 2: wider than the wall, whose
/// width is at `out`; 3: too tall.
///
/// # Safety
/// `outer` holds `n` points, `given` three and `out` has room for four.
#[no_mangle]
pub unsafe extern "C" fn opening(outer: *const DVec3, n: usize, given: *const DVec3, out: *mut DVec3) -> u32 {
    let outer = std::slice::from_raw_parts(outer, n);
    let &[normal, at, size] = &*(given as *const [DVec3; 3]);
    match opening::corners(outer, normal, at, size.x, size.y, size.z) {
        Ok(c) => {
            *(out as *mut [DVec3; 4]) = c;
            0
        }
        Err(opening::NoFit::NotUpright) => 1,
        Err(opening::NoFit::Wide(have)) => {
            *out = DVec3::splat(have);
            2
        }
        Err(opening::NoFit::Tall(_)) => 3,
    }
}
