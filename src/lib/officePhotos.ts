/**
 * Real photographs taken inside a company's office, in the building it is
 * placed in on the map. Only ones published under an open licence, credited
 * as it asks. The files are public/offices/<company>.webp, 960 by 640.
 */
type OfficePhoto = {
  site: string;
  alt: string;
  year: number;
  by: string;
  source: string;
  license: string;
  terms: string;
};

const commons = "https://commons.wikimedia.org/wiki/File:";
const cc = "https://creativecommons.org/licenses/";

export const officePhotos: Record<string, OfficePhoto | undefined> = {
  airbnb: {
    site: "b-888-brannan-st",
    alt: "The atrium, with a planted wall between the meeting rooms and people working on the benches below",
    year: 2017,
    by: "Dllu",
    source: commons + "Atrium_of_AirBnB_Headquarters_at_888_Brannan_St,_San_Francisco.jpg",
    license: "CC BY-SA 4.0",
    terms: cc + "by-sa/4.0/",
  },
  anthropic: {
    site: "b-500-howard-st",
    alt: "The lobby, with a timber A-frame booth beside a small table and plants",
    year: 2024,
    by: "Alecsandra Dragoi / DSIT",
    source: commons + "Secretary_of_State_Peter_Kyle_visits_Anthropic_in_San_Francisco._(54098999333).jpg",
    license: "CC BY 2.0",
    terms: cc + "by/2.0/",
  },
};
