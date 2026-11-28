// The map: Midtown Manhattan, 1978. The Citicorp tower stands at the origin on four stilts set in the MIDDLE of each
// side (+ a central core); St. Peter's church tucks under the north-east corner the tower hangs over. Lexington Ave
// runs north-south (along z) east of the block (x = LEX), 53rd St runs east-west (along x) south of it (z = ST53).
// North = -z. Side sets far away: the night office floor being welded (OFFICE), the engineer's office (ENG).
export type P3 = [number, number, number];
export const HALF = 24;           // tower plan half-width (48 m square)
export const STILT = 35;          // the stilts: 9 storeys
export const ROOF = 248;          // top of the shaft; the slanted crown above it
export const CROWN = 279;
export const LEX = 40;            // centre line of Lexington Avenue (x)
export const ST53 = 40;           // centre line of 53rd Street (z)
export const STREET_W = 9;        // half-width of the roadway
export const WALK = 5;            // sidewalk width
export const OFFICE: P3 = [900, 0, 0];
export const ENG: P3 = [-900, 0, 0];
export const H = (_x: number, _z: number) => 0;
export const at = (x: number, z: number, dy = 0): P3 => [x, dy, z];
/** where the church sits: under the tower's north-east corner (x > 0, z < 0) */
export const CHURCH = { x0: 5, x1: 22, z0: -22, z1: -5, h: 24 };
export const SETS = {};
