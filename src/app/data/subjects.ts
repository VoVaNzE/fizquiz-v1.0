import pdfKinematics from "../../imports/kinematics.pdf?url";
import pdfDynamics from "../../imports/dynamics.pdf?url";
import pdfConservationLaws from "../../imports/conservation-laws.pdf?url";
import pdfStatics from "../../imports/statics.pdf?url";
import pdfElectrostatics from "../../imports/electrostatics.pdf?url";
import pdfCurrent from "../../imports/current.pdf?url";
import pdfMagnetism from "../../imports/magnetism.pdf?url";
import pdfOscillations from "../../imports/oscillations.pdf?url";
import pdfOptics from "../../imports/optics.pdf?url";

export interface Task {
  id: number;
  question: string;
  answer: string;
}

export interface Topic {
  id: number;
  title: string;
  pdfUrl: string;
  // Ключ файла в src/app/data/questions/<questionsKey>.json — оттуда
  // TopicDetail подгружает задания для этой темы (см. src/app/services/fipiService.ts).
  questionsKey: string;
  tasks: Task[];
}

export interface Subject {
  id: number;
  name: string;
  description: string;
  icon: string;
  topics: Topic[];
}

export const subjects: Subject[] = [
  {
    id: 3,
    name: "Физика",
    description: "Подготовка к ОГЭ по физике",
    icon: "⚡",
    topics: [
      {
        id: 1,
        title: "Кинематика",
        pdfUrl: pdfKinematics,
        questionsKey: "kinematics",
        tasks: [],
      },
      {
        id: 2,
        title: "Динамика",
        pdfUrl: pdfDynamics,
        questionsKey: "dynamics",
        tasks: [],
      },
      {
        id: 3,
        title: "Законы сохранения",
        pdfUrl: pdfConservationLaws,
        questionsKey: "conservation-laws",
        tasks: [],
      },
      {
        id: 4,
        title: "Статика",
        pdfUrl: pdfStatics,
        questionsKey: "statics",
        tasks: [],
      },
      {
        id: 5,
        title: "Электростатика",
        pdfUrl: pdfElectrostatics,
        questionsKey: "electrostatics",
        tasks: [],
      },
      {
        id: 6,
        title: "Постоянный ток",
        pdfUrl: pdfCurrent,
        questionsKey: "current",
        tasks: [],
      },
      {
        id: 7,
        title: "Магнитные явления",
        pdfUrl: pdfMagnetism,
        questionsKey: "magnetism",
        tasks: [],
      },
      {
        id: 8,
        title: "Колебания и волны",
        pdfUrl: pdfOscillations,
        questionsKey: "oscillations",
        tasks: [],
      },
      {
        id: 9,
        title: "Оптика",
        pdfUrl: pdfOptics,
        questionsKey: "optics",
        tasks: [],
      },
    ],
  },
];
