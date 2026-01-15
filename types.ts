
export enum Distance {
  FIVE_K = '5k',
  TEN_K = '10k',
  HALF_MARATHON = '半马',
  FULL_MARATHON = '全马'
}

export enum Method {
  HANSONS = '汉森训练法 (Hansons)',
  DANIELS = '丹尼尔斯 VDOT (Daniels)',
  MAFFETONE = 'MAF180 低心率',
  BASE_BUILDING = '基础有氧跑'
}

export interface TrainingDay {
  day: string;
  type: string;
  description: string;
  pace: string;
  distance?: string;
}

export interface TrainingWeek {
  weekNumber: number;
  days: TrainingDay[];
  weeklySummary: string;
}

export interface TrainingPlan {
  title: string;
  distance: string;
  targetTime: string;
  method: string;
  weeks: TrainingWeek[];
  startDate?: string; // ISO string
  keyPaces: {
    easy: string;
    marathon: string;
    threshold: string;
    interval: string;
  };
}

export interface UserStats {
  totalKm: number;
  completedDays: number;
  level: string;
}
