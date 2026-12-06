export type Gender = "male" | "female";

export interface Person {
  id: string;
  name: string;
  gender: Gender;
  /** YYYY-MM-DD, or YYYY when only the year is known, or "" when unknown. */
  dob: string;
  /**
   * Set when the person has passed away: YYYY-MM-DD, YYYY (year only),
   * or "?" (late, date unknown). Empty / null means living.
   */
  dod?: string | null;
  /** data URL or remote URL */
  photo?: string | null;
  house?: string;
  occupation?: string;
  location?: string;
  phone?: string;
  bio?: string;
  fatherId?: string | null;
  motherId?: string | null;
  spouseIds: string[];
}

export type Orientation = "vertical" | "horizontal";
export type EdgeStyle = "curved" | "step";
