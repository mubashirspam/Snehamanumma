export type Gender = "male" | "female";

export interface Person {
  id: string;
  name: string;
  gender: Gender;
  /** YYYY-MM-DD */
  dob: string;
  /** YYYY-MM-DD when the person passed away */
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
