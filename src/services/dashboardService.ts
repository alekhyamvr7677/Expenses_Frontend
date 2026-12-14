
import api from "./api";

export type DashboardPeriod = "DAILY" | "CUSTOM";

export interface DashboardSummaryParams {
  period: DashboardPeriod;
  date?: string;
  startDate?: string;
  endDate?: string;
  bankId?: number;
  categoryId?: number;
}

export interface DashboardSummaryResponse {
  summary: {
    currentBalance: number;
    totalExpenses: number;
    totalIncome: number;
    totalTransactions: number;
  };

  dailyExpenses: {
    transactionId: number;
    bankId: number;
    categoryId: number;
    date: string;
    category: string;
    amount: number;
    description: string;
  }[];

  categoryBreakdown: {
    categoryId: number;
    categoryName: string;
    totalAmount: number;
  }[];
}

export const getDashboardSummary = async (
  params: DashboardSummaryParams
): Promise<DashboardSummaryResponse> => {
  const response = await api.get<DashboardSummaryResponse>(
    "/dashboard/summary",
    {
      params: {
        period: params.period,

        ...(params.period === "DAILY"
          ? { date: params.date }
          : {
              startDate: params.startDate,
              endDate: params.endDate,
            }),

        ...(params.bankId !== undefined && {
          bankId: params.bankId,
        }),

        ...(params.categoryId !== undefined && {
          categoryId: params.categoryId,
        }),
      },
    }
  );

  return response.data;
};
