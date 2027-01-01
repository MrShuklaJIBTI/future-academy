export type NcertClassGrade = 9 | 10 | 11 | 12;
export type NcertSubjectName = "Mathematics" | "Science";

export interface NcertChapterEntry {
  chapterNumber: number;
  title: string;
  bookTitle: string;
  pdfCode: string | null;
  pdfUrl: string | null;
}

export interface NcertSubjectCatalog {
  name: NcertSubjectName;
  chapters: NcertChapterEntry[];
}

export interface NcertClassCatalog {
  grade: NcertClassGrade;
  label: string;
  subjects: NcertSubjectCatalog[];
}

function directPdfChapter(
  chapterNumber: number,
  title: string,
  bookTitle: string,
  pdfCode: string
): NcertChapterEntry {
  return {
    chapterNumber,
    title,
    bookTitle,
    pdfCode,
    pdfUrl: `https://ncert.nic.in/textbook/pdf/${pdfCode}.pdf`,
  };
}

function cbseSyllabusChapter(
  chapterNumber: number,
  title: string,
  bookTitle: string
): NcertChapterEntry {
  return {
    chapterNumber,
    title,
    bookTitle,
    pdfCode: null,
    pdfUrl: null,
  };
}

export const NCERT_TEXTBOOK_CATALOG: NcertClassCatalog[] = [
  {
    grade: 9,
    label: "Class 9",
    subjects: [
      {
        name: "Mathematics",
        chapters: [
          cbseSyllabusChapter(1, "Number Systems", "CBSE Class 9 Mathematics"),
          cbseSyllabusChapter(2, "Polynomials", "CBSE Class 9 Mathematics"),
          cbseSyllabusChapter(3, "Coordinate Geometry", "CBSE Class 9 Mathematics"),
          cbseSyllabusChapter(4, "Linear Equations in Two Variables", "CBSE Class 9 Mathematics"),
          cbseSyllabusChapter(5, "Introduction to Euclid's Geometry", "CBSE Class 9 Mathematics"),
          cbseSyllabusChapter(6, "Lines and Angles", "CBSE Class 9 Mathematics"),
          cbseSyllabusChapter(7, "Triangles", "CBSE Class 9 Mathematics"),
          cbseSyllabusChapter(8, "Quadrilaterals", "CBSE Class 9 Mathematics"),
          cbseSyllabusChapter(9, "Circles", "CBSE Class 9 Mathematics"),
          cbseSyllabusChapter(10, "Heron's Formula", "CBSE Class 9 Mathematics"),
          cbseSyllabusChapter(11, "Surface Areas and Volumes", "CBSE Class 9 Mathematics"),
          cbseSyllabusChapter(12, "Statistics", "CBSE Class 9 Mathematics"),
        ],
      },
      {
        name: "Science",
        chapters: [
          cbseSyllabusChapter(1, "Matter in Our Surroundings", "CBSE Class 9 Science"),
          cbseSyllabusChapter(2, "Is Matter Around Us Pure?", "CBSE Class 9 Science"),
          cbseSyllabusChapter(3, "Atoms and Molecules", "CBSE Class 9 Science"),
          cbseSyllabusChapter(4, "Structure of the Atom", "CBSE Class 9 Science"),
          cbseSyllabusChapter(5, "The Fundamental Unit of Life", "CBSE Class 9 Science"),
          cbseSyllabusChapter(6, "Tissues", "CBSE Class 9 Science"),
          cbseSyllabusChapter(7, "Motion", "CBSE Class 9 Science"),
          cbseSyllabusChapter(8, "Force and Laws of Motion", "CBSE Class 9 Science"),
          cbseSyllabusChapter(9, "Gravitation", "CBSE Class 9 Science"),
          cbseSyllabusChapter(10, "Work and Energy", "CBSE Class 9 Science"),
          cbseSyllabusChapter(11, "Sound", "CBSE Class 9 Science"),
          cbseSyllabusChapter(12, "Improvement in Food Resources", "CBSE Class 9 Science"),
        ],
      },
    ],
  },
  {
    grade: 10,
    label: "Class 10",
    subjects: [
      {
        name: "Mathematics",
        chapters: [
          directPdfChapter(1, "Real Numbers", "Mathematics", "jemh101"),
          directPdfChapter(2, "Polynomials", "Mathematics", "jemh102"),
          directPdfChapter(3, "Pair of Linear Equations in Two Variables", "Mathematics", "jemh103"),
          directPdfChapter(4, "Quadratic Equations", "Mathematics", "jemh104"),
          directPdfChapter(5, "Arithmetic Progressions", "Mathematics", "jemh105"),
          directPdfChapter(6, "Triangles", "Mathematics", "jemh106"),
          directPdfChapter(7, "Coordinate Geometry", "Mathematics", "jemh107"),
          directPdfChapter(8, "Introduction to Trigonometry", "Mathematics", "jemh108"),
          directPdfChapter(9, "Some Applications of Trigonometry", "Mathematics", "jemh109"),
          directPdfChapter(10, "Circles", "Mathematics", "jemh110"),
          directPdfChapter(11, "Areas Related to Circles", "Mathematics", "jemh111"),
          directPdfChapter(12, "Surface Areas and Volumes", "Mathematics", "jemh112"),
          directPdfChapter(13, "Statistics", "Mathematics", "jemh113"),
          directPdfChapter(14, "Probability", "Mathematics", "jemh114"),
        ],
      },
      {
        name: "Science",
        chapters: [
          directPdfChapter(1, "Chemical Reactions and Equations", "Science", "jesc101"),
          directPdfChapter(2, "Acids, Bases and Salts", "Science", "jesc102"),
          directPdfChapter(3, "Metals and Non-metals", "Science", "jesc103"),
          directPdfChapter(4, "Carbon and its Compounds", "Science", "jesc104"),
          directPdfChapter(5, "Life Processes", "Science", "jesc105"),
          directPdfChapter(6, "Control and Coordination", "Science", "jesc106"),
          directPdfChapter(7, "How do Organisms Reproduce?", "Science", "jesc107"),
          directPdfChapter(8, "Heredity", "Science", "jesc108"),
          directPdfChapter(9, "Light – Reflection and Refraction", "Science", "jesc109"),
          directPdfChapter(10, "The Human Eye and the Colourful World", "Science", "jesc110"),
          directPdfChapter(11, "Electricity", "Science", "jesc111"),
          directPdfChapter(12, "Magnetic Effects of Electric Current", "Science", "jesc112"),
          directPdfChapter(13, "Our Environment", "Science", "jesc113"),
        ],
      },
    ],
  },
  {
    grade: 11,
    label: "Class 11",
    subjects: [
      {
        name: "Mathematics",
        chapters: [
          directPdfChapter(1, "Sets", "Mathematics", "kemh101"),
          directPdfChapter(2, "Relations and Functions", "Mathematics", "kemh102"),
          directPdfChapter(3, "Trigonometric Functions", "Mathematics", "kemh103"),
          directPdfChapter(4, "Complex Numbers and Quadratic Equations", "Mathematics", "kemh104"),
          directPdfChapter(5, "Linear Inequalities", "Mathematics", "kemh105"),
          directPdfChapter(6, "Permutations and Combinations", "Mathematics", "kemh106"),
          directPdfChapter(7, "Binomial Theorem", "Mathematics", "kemh107"),
          directPdfChapter(8, "Sequences and Series", "Mathematics", "kemh108"),
          directPdfChapter(9, "Straight Lines", "Mathematics", "kemh109"),
          directPdfChapter(10, "Conic Sections", "Mathematics", "kemh110"),
          directPdfChapter(11, "Introduction to Three Dimensional Geometry", "Mathematics", "kemh111"),
          directPdfChapter(12, "Limits and Derivatives", "Mathematics", "kemh112"),
          directPdfChapter(13, "Statistics", "Mathematics", "kemh113"),
          directPdfChapter(14, "Probability", "Mathematics", "kemh114"),
        ],
      },
    ],
  },
  {
    grade: 12,
    label: "Class 12",
    subjects: [
      {
        name: "Mathematics",
        chapters: [
          directPdfChapter(1, "Relations and Functions", "Mathematics Part I", "lemh101"),
          directPdfChapter(2, "Inverse Trigonometric Functions", "Mathematics Part I", "lemh102"),
          directPdfChapter(3, "Matrices", "Mathematics Part I", "lemh103"),
          directPdfChapter(4, "Determinants", "Mathematics Part I", "lemh104"),
          directPdfChapter(5, "Continuity and Differentiability", "Mathematics Part I", "lemh105"),
          directPdfChapter(6, "Application of Derivatives", "Mathematics Part I", "lemh106"),
          directPdfChapter(7, "Integrals", "Mathematics Part II", "lemh201"),
          directPdfChapter(8, "Application of Integrals", "Mathematics Part II", "lemh202"),
          directPdfChapter(9, "Differential Equations", "Mathematics Part II", "lemh203"),
          directPdfChapter(10, "Vector Algebra", "Mathematics Part II", "lemh204"),
          directPdfChapter(11, "Three Dimensional Geometry", "Mathematics Part II", "lemh205"),
          directPdfChapter(12, "Linear Programming", "Mathematics Part II", "lemh206"),
          directPdfChapter(13, "Probability", "Mathematics Part II", "lemh207"),
        ],
      },
    ],
  },
];

export function getNcertSubjects(grade: NcertClassGrade): NcertSubjectCatalog[] {
  return NCERT_TEXTBOOK_CATALOG.find((c) => c.grade === grade)?.subjects ?? [];
}

export function getNcertChapters(
  grade: NcertClassGrade,
  subject: NcertSubjectName
): NcertChapterEntry[] {
  return getNcertSubjects(grade).find((s) => s.name === subject)?.chapters ?? [];
}
