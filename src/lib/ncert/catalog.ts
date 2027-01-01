export type NcertClassGrade = 9 | 10 | 11 | 12;
export type NcertSubjectName = "Mathematics" | "Science";

export interface NcertChapterEntry {
  chapterNumber: number;
  title: string;
  bookTitle: string;
  pdfCode: string;
  pdfUrl: string;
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

function pdfUrl(code: string): string {
  return `https://ncert.nic.in/textbook/pdf/${code}.pdf`;
}

function ch(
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
    pdfUrl: pdfUrl(pdfCode),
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
          ch(1, "Orienting Yourself: The Use of Coordinates", "Ganita Manjari (Part I)", "iemh101"),
          ch(2, "Introduction to Linear Polynomials", "Ganita Manjari (Part I)", "iemh102"),
          ch(3, "The World of Numbers", "Ganita Manjari (Part I)", "iemh103"),
          ch(4, "Exploring Algebraic Identities", "Ganita Manjari (Part I)", "iemh104"),
          ch(5, "I'm Up and Down, and Round and Round", "Ganita Manjari (Part I)", "iemh105"),
          ch(6, "Measuring Space: Perimeter and Area", "Ganita Manjari (Part I)", "iemh106"),
          ch(7, "The Mathematics of Maybe: Introduction to Probability", "Ganita Manjari (Part I)", "iemh107"),
          ch(8, "Predicting What Comes Next: Exploring Sequences and Progressions", "Ganita Manjari (Part I)", "iemh108"),
          ch(9, "Propositions and their Converses", "Ganita Manjari (Part II)", "iemh201"),
          ch(10, "How Quantities Combine: Understanding Data", "Ganita Manjari (Part II)", "iemh202"),
          ch(11, "The World of Algorithms", "Ganita Manjari (Part II)", "iemh203"),
          ch(12, "Quadrilaterals", "Ganita Manjari (Part II)", "iemh204"),
          ch(13, "Two Variables, One Line", "Ganita Manjari (Part II)", "iemh205"),
          ch(14, "Math of Space: Surface Area and Volume", "Ganita Manjari (Part II)", "iemh206"),
        ],
      },
      {
        name: "Science",
        chapters: [
          ch(1, "Exploration: Entering the World of Secondary Science", "Exploration", "iesc101"),
          ch(2, "Cell: The Building Block of Life", "Exploration", "iesc102"),
          ch(3, "Tissues in Action", "Exploration", "iesc103"),
          ch(4, "Describing Motion Around Us", "Exploration", "iesc104"),
          ch(5, "Exploring Mixtures and their Separation", "Exploration", "iesc105"),
          ch(6, "How Forces Affect Motion", "Exploration", "iesc106"),
          ch(7, "Work, Energy, and Simple Machines", "Exploration", "iesc107"),
          ch(8, "Journey Inside the Atom", "Exploration", "iesc108"),
          ch(9, "Atomic Foundations of Matter", "Exploration", "iesc109"),
          ch(10, "Sound Waves: Characteristics and Applications", "Exploration", "iesc110"),
          ch(11, "Reproduction: How Life Continues", "Exploration", "iesc111"),
          ch(12, "Patterns in Life: Diversity and Classification", "Exploration", "iesc112"),
          ch(13, "Earth as a System: Energy, Matter, and Life", "Exploration", "iesc113"),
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
          ch(1, "Real Numbers", "Mathematics", "jemh101"),
          ch(2, "Polynomials", "Mathematics", "jemh102"),
          ch(3, "Pair of Linear Equations in Two Variables", "Mathematics", "jemh103"),
          ch(4, "Quadratic Equations", "Mathematics", "jemh104"),
          ch(5, "Arithmetic Progressions", "Mathematics", "jemh105"),
          ch(6, "Triangles", "Mathematics", "jemh106"),
          ch(7, "Coordinate Geometry", "Mathematics", "jemh107"),
          ch(8, "Introduction to Trigonometry", "Mathematics", "jemh108"),
          ch(9, "Some Applications of Trigonometry", "Mathematics", "jemh109"),
          ch(10, "Circles", "Mathematics", "jemh110"),
          ch(11, "Areas Related to Circles", "Mathematics", "jemh111"),
          ch(12, "Surface Areas and Volumes", "Mathematics", "jemh112"),
          ch(13, "Statistics", "Mathematics", "jemh113"),
          ch(14, "Probability", "Mathematics", "jemh114"),
        ],
      },
      {
        name: "Science",
        chapters: [
          ch(1, "Chemical Reactions and Equations", "Science", "jesc101"),
          ch(2, "Acids, Bases and Salts", "Science", "jesc102"),
          ch(3, "Metals and Non-metals", "Science", "jesc103"),
          ch(4, "Carbon and its Compounds", "Science", "jesc104"),
          ch(5, "Life Processes", "Science", "jesc105"),
          ch(6, "Control and Coordination", "Science", "jesc106"),
          ch(7, "How do Organisms Reproduce?", "Science", "jesc107"),
          ch(8, "Heredity", "Science", "jesc108"),
          ch(9, "Light – Reflection and Refraction", "Science", "jesc109"),
          ch(10, "The Human Eye and the Colourful World", "Science", "jesc110"),
          ch(11, "Electricity", "Science", "jesc111"),
          ch(12, "Magnetic Effects of Electric Current", "Science", "jesc112"),
          ch(13, "Our Environment", "Science", "jesc113"),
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
          ch(1, "Sets", "Mathematics", "kemh101"),
          ch(2, "Relations and Functions", "Mathematics", "kemh102"),
          ch(3, "Trigonometric Functions", "Mathematics", "kemh103"),
          ch(4, "Complex Numbers and Quadratic Equations", "Mathematics", "kemh104"),
          ch(5, "Linear Inequalities", "Mathematics", "kemh105"),
          ch(6, "Permutations and Combinations", "Mathematics", "kemh106"),
          ch(7, "Binomial Theorem", "Mathematics", "kemh107"),
          ch(8, "Sequences and Series", "Mathematics", "kemh108"),
          ch(9, "Straight Lines", "Mathematics", "kemh109"),
          ch(10, "Conic Sections", "Mathematics", "kemh110"),
          ch(11, "Introduction to Three Dimensional Geometry", "Mathematics", "kemh111"),
          ch(12, "Limits and Derivatives", "Mathematics", "kemh112"),
          ch(13, "Statistics", "Mathematics", "kemh113"),
          ch(14, "Probability", "Mathematics", "kemh114"),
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
          ch(1, "Relations and Functions", "Mathematics Part I", "lemh101"),
          ch(2, "Inverse Trigonometric Functions", "Mathematics Part I", "lemh102"),
          ch(3, "Matrices", "Mathematics Part I", "lemh103"),
          ch(4, "Determinants", "Mathematics Part I", "lemh104"),
          ch(5, "Continuity and Differentiability", "Mathematics Part I", "lemh105"),
          ch(6, "Application of Derivatives", "Mathematics Part I", "lemh106"),
          ch(7, "Integrals", "Mathematics Part II", "lemh201"),
          ch(8, "Application of Integrals", "Mathematics Part II", "lemh202"),
          ch(9, "Differential Equations", "Mathematics Part II", "lemh203"),
          ch(10, "Vector Algebra", "Mathematics Part II", "lemh204"),
          ch(11, "Three Dimensional Geometry", "Mathematics Part II", "lemh205"),
          ch(12, "Linear Programming", "Mathematics Part II", "lemh206"),
          ch(13, "Probability", "Mathematics Part II", "lemh207"),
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
