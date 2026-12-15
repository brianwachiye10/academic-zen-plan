import { featureSupabase as supabase } from "@/integrations/supabase/featureClient";

const USER_DATA_TABLES = [
  // Child / participant tables first
  "split_participants",
  "recurring_expense_participants",
  "debt_settlements",
  "roommate_balances",
  "settlements",
  "expense_splits",

  // Feature tables
  "assignments",
  "calendar_events",
  "check_ins",
  "courses",
  "debts",
  "financial_goals",
  "locations",
  "monthly_budgets",
  "notes",
  "notification_history",
  "notification_preferences",
  "push_subscriptions",
  "planned_study_sessions",
  "recurring_expenses",
  "roommates",
  "study_plans",
  "study_session_logs",
  "study_sessions",
  "timetable_entries",
  "topics",
  "transactions",
  "user_achievements",
  "user_profiles",
] as const;

type UserDataTable = (typeof USER_DATA_TABLES)[number];
type RelatedUserDataTable =
  | "split_participants"
  | "recurring_expense_participants"
  | "debt_settlements";
type UserDataView = "roommate_balances";
type UserOwnedDataTable = Exclude<UserDataTable, RelatedUserDataTable | UserDataView>;

type UserRowsReader = (userId: string) => Promise<unknown[]>;

function isMissingTableError(error: unknown): boolean {
  return typeof error === "object" &&
    error !== null &&
    "code" in error &&
    ["42P01", "PGRST205"].includes(String(error.code));
}

function isForeignKeyViolation(error: unknown): boolean {
  return typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23503";
}

const userRowsReaders: Record<UserOwnedDataTable, UserRowsReader> = {
  assignments: async (userId) => {
    const { data, error } = await supabase.from("assignments").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  calendar_events: async (userId) => {
    const { data, error } = await supabase.from("calendar_events").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  check_ins: async (userId) => {
    const { data, error } = await supabase.from("check_ins").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  courses: async (userId) => {
    const { data, error } = await supabase.from("courses").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  debts: async (userId) => {
    const { data, error } = await supabase.from("debts").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  expense_splits: async (userId) => {
    const { data, error } = await supabase.from("expense_splits").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  financial_goals: async (userId) => {
    const { data, error } = await supabase.from("financial_goals").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  locations: async (userId) => {
    const { data, error } = await supabase.from("locations").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  monthly_budgets: async (userId) => {
    const { data, error } = await supabase.from("monthly_budgets").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  notes: async (userId) => {
    const { data, error } = await supabase.from("notes").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  notification_history: async (userId) => {
    const { data, error } = await supabase.from("notification_history").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  notification_preferences: async (userId) => {
    const { data, error } = await supabase.from("notification_preferences").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  push_subscriptions: async (userId) => {
    const { data, error } = await supabase.from("push_subscriptions").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  planned_study_sessions: async (userId) => {
    const { data, error } = await supabase.from("planned_study_sessions").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  recurring_expenses: async (userId) => {
    const { data, error } = await supabase.from("recurring_expenses").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  roommates: async (userId) => {
    const { data, error } = await supabase.from("roommates").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  settlements: async (userId) => {
    const { data, error } = await supabase.from("settlements").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  study_plans: async (userId) => {
    const { data, error } = await supabase.from("study_plans").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  study_session_logs: async (userId) => {
    const { data, error } = await supabase.from("study_session_logs").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  study_sessions: async (userId) => {
    const { data, error } = await supabase.from("study_sessions").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  timetable_entries: async (userId) => {
    const { data, error } = await supabase.from("timetable_entries").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  topics: async (userId) => {
    const { data, error } = await supabase.from("topics").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  transactions: async (userId) => {
    const { data, error } = await supabase.from("transactions").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  user_achievements: async (userId) => {
    const { data, error } = await supabase.from("user_achievements").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
  user_profiles: async (userId) => {
    const { data, error } = await supabase.from("user_profiles").select("*").eq("user_id", userId);
    if (error) throw error;
    return data;
  },
};

const userRowIdReaders: Record<
  "debts" | "expense_splits" | "recurring_expenses",
  (userId: string) => Promise<string[]>
> = {
  debts: async (userId) => {
    const { data, error } = await supabase.from("debts").select("id").eq("user_id", userId);
    if (error) throw error;
    return data.map(({ id }) => id);
  },
  expense_splits: async (userId) => {
    const { data, error } = await supabase.from("expense_splits").select("id").eq("user_id", userId);
    if (error) throw error;
    return data.map(({ id }) => id);
  },
  recurring_expenses: async (userId) => {
    const { data, error } = await supabase.from("recurring_expenses").select("id").eq("user_id", userId);
    if (error) throw error;
    return data.map(({ id }) => id);
  },
};

const userRowsDeleters: Record<UserOwnedDataTable, (userId: string) => Promise<void>> = {
  assignments: async (userId) => {
    const { error } = await supabase.from("assignments").delete().eq("user_id", userId);
    if (error) throw error;
  },
  calendar_events: async (userId) => {
    const { error } = await supabase.from("calendar_events").delete().eq("user_id", userId);
    if (error) throw error;
  },
  check_ins: async (userId) => {
    const { error } = await supabase.from("check_ins").delete().eq("user_id", userId);
    if (error) throw error;
  },
  courses: async (userId) => {
    const { error } = await supabase.from("courses").delete().eq("user_id", userId);
    if (error) throw error;
  },
  debts: async (userId) => {
    const { error } = await supabase.from("debts").delete().eq("user_id", userId);
    if (error) throw error;
  },
  expense_splits: async (userId) => {
    const { error } = await supabase.from("expense_splits").delete().eq("user_id", userId);
    if (error) throw error;
  },
  financial_goals: async (userId) => {
    const { error } = await supabase.from("financial_goals").delete().eq("user_id", userId);
    if (error) throw error;
  },
  locations: async (userId) => {
    const { error } = await supabase.from("locations").delete().eq("user_id", userId);
    if (error) throw error;
  },
  monthly_budgets: async (userId) => {
    const { error } = await supabase.from("monthly_budgets").delete().eq("user_id", userId);
    if (error) throw error;
  },
  notes: async (userId) => {
    const { error } = await supabase.from("notes").delete().eq("user_id", userId);
    if (error) throw error;
  },
  notification_history: async (userId) => {
    const { error } = await supabase.from("notification_history").delete().eq("user_id", userId);
    if (error) throw error;
  },
  notification_preferences: async (userId) => {
    const { error } = await supabase.from("notification_preferences").delete().eq("user_id", userId);
    if (error) throw error;
  },
  push_subscriptions: async (userId) => {
    const { error } = await supabase.from("push_subscriptions").delete().eq("user_id", userId);
    if (error) throw error;
  },
  planned_study_sessions: async (userId) => {
    const { error } = await supabase.from("planned_study_sessions").delete().eq("user_id", userId);
    if (error) throw error;
  },
  recurring_expenses: async (userId) => {
    const { error } = await supabase.from("recurring_expenses").delete().eq("user_id", userId);
    if (error) throw error;
  },
  roommates: async (userId) => {
    const { error } = await supabase.from("roommates").delete().eq("user_id", userId);
    if (error) throw error;
  },
  settlements: async (userId) => {
    const { error } = await supabase.from("settlements").delete().eq("user_id", userId);
    if (error) throw error;
  },
  study_plans: async (userId) => {
    const { error } = await supabase.from("study_plans").delete().eq("user_id", userId);
    if (error) throw error;
  },
  study_session_logs: async (userId) => {
    const { error } = await supabase.from("study_session_logs").delete().eq("user_id", userId);
    if (error) throw error;
  },
  study_sessions: async (userId) => {
    const { error } = await supabase.from("study_sessions").delete().eq("user_id", userId);
    if (error) throw error;
  },
  timetable_entries: async (userId) => {
    const { error } = await supabase.from("timetable_entries").delete().eq("user_id", userId);
    if (error) throw error;
  },
  topics: async (userId) => {
    const { error } = await supabase.from("topics").delete().eq("user_id", userId);
    if (error) throw error;
  },
  transactions: async (userId) => {
    const { error } = await supabase.from("transactions").delete().eq("user_id", userId);
    if (error) throw error;
  },
  user_achievements: async (userId) => {
    const { error } = await supabase.from("user_achievements").delete().eq("user_id", userId);
    if (error) throw error;
  },
  user_profiles: async (userId) => {
    const { error } = await supabase.from("user_profiles").delete().eq("user_id", userId);
    if (error) throw error;
  },
};

const LOCAL_DATA_KEYS = [
  "academic_courses",
  "academic_assignments",
  "academic_events",
  "academic_study_sessions",
  "academic_settings",
  "academic_transactions",
  "academic_budgets",
  "academic_financial_goals",
  "academic_topics",
  "academic_study_plans",
  "academic_study_session_logs",
  "academic_locations",
  "academic_checkins",
  "academic_timer_sessions",
  "academic_timer_settings",
  "academic_bible_verses",
  "academic_motivational_quotes",
  "academic_verse_reflections",
  "academic_verse_collections",
  "academic_inspiration_preferences",
  "daily_verse_date",
  "daily_verse_id",
  "daily_quote_id",
] as const;

async function getAuthenticatedUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error("You must be signed in to manage saved data.");
  return data.user;
}

async function getUserRows(table: UserOwnedDataTable, userId: string) {
  return userRowsReaders[table](userId);
}

async function safeExportRead<T>(
  table: string,
  read: () => Promise<T>,
): Promise<T | undefined> {
  try {
    return await read();
  } catch (error) {
    console.warn(`Omitting ${table} from data export because it could not be read:`, error);
    return undefined;
  }
}

async function getUserRowIds(
  table: keyof typeof userRowIdReaders,
  userId: string,
) {
  return userRowIdReaders[table](userId);
}

async function getUserRowIdsForClear(
  table: keyof typeof userRowIdReaders,
  userId: string,
  failures: string[],
): Promise<string[]> {
  try {
    return await getUserRowIds(table, userId);
  } catch (error) {
    const label = `${table} relationship lookup`;
    if (isMissingTableError(error)) {
      console.warn(`Skipping ${label} because the table does not exist.`);
      return [];
    }
    if (isForeignKeyViolation(error)) {
      console.warn(`Unable to resolve ${label} because of a foreign-key dependency:`, error);
    } else {
      console.error(`Unable to resolve ${label}:`, error);
    }
    failures.push(label);
    return [];
  }
}

async function deleteOwnedRows(table: UserOwnedDataTable, userId: string) {
  return userRowsDeleters[table](userId);
}

async function getRelatedRows(table: "debt_settlements", ids: string[]) {
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from(table)
    .select("*")
    .in("debt_id", ids);
  if (error) throw error;
  return data;
}

async function getSplitParticipants(ids: string[]) {
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from("split_participants")
    .select("*")
    .in("split_id", ids);
  if (error) throw error;
  return data;
}

async function getRecurringExpenseParticipants(ids: string[]) {
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from("recurring_expense_participants")
    .select("*")
    .in("recurring_expense_id", ids);
  if (error) throw error;
  return data;
}

async function clearRoommateBalances(): Promise<void> {
  // This read-only view is cleared by deleting its underlying participant and debt rows.
}

function getLocalData() {
  return Object.fromEntries(
    LOCAL_DATA_KEYS.flatMap((key) => {
      const value = localStorage.getItem(key);
      if (value === null) return [];

      try {
        return [[key, JSON.parse(value)]];
      } catch {
        return [[key, value]];
      }
    }),
  );
}

export async function downloadUserDataExport(): Promise<void> {
  const user = await getAuthenticatedUser();
  const [
    assignments,
    calendarEvents,
    checkIns,
    courses,
    debts,
    expenseSplits,
    financialGoals,
    locations,
    monthlyBudgets,
    notes,
    notificationHistory,
    notificationPreferences,
    plannedStudySessions,
    pushSubscriptions,
    recurringExpenses,
    roommates,
    settlements,
    studyPlans,
    studySessionLogs,
    studySessions,
    timetableEntries,
    topics,
    transactions,
    userAchievements,
    userProfiles,
  ] = await Promise.all([
    safeExportRead("assignments", () => getUserRows("assignments", user.id)),
    safeExportRead("calendar_events", () => getUserRows("calendar_events", user.id)),
    safeExportRead("check_ins", () => getUserRows("check_ins", user.id)),
    safeExportRead("courses", () => getUserRows("courses", user.id)),
    safeExportRead("debts", () => getUserRows("debts", user.id)),
    safeExportRead("expense_splits", () => getUserRows("expense_splits", user.id)),
    safeExportRead("financial_goals", () => getUserRows("financial_goals", user.id)),
    safeExportRead("locations", () => getUserRows("locations", user.id)),
    safeExportRead("monthly_budgets", () => getUserRows("monthly_budgets", user.id)),
    safeExportRead("notes", () => getUserRows("notes", user.id)),
    safeExportRead("notification_history", () => getUserRows("notification_history", user.id)),
    safeExportRead("notification_preferences", () => getUserRows("notification_preferences", user.id)),
    safeExportRead("planned_study_sessions", () => getUserRows("planned_study_sessions", user.id)),
    safeExportRead("push_subscriptions", () => getUserRows("push_subscriptions", user.id)),
    safeExportRead("recurring_expenses", () => getUserRows("recurring_expenses", user.id)),
    safeExportRead("roommates", () => getUserRows("roommates", user.id)),
    safeExportRead("settlements", () => getUserRows("settlements", user.id)),
    safeExportRead("study_plans", () => getUserRows("study_plans", user.id)),
    safeExportRead("study_session_logs", () => getUserRows("study_session_logs", user.id)),
    safeExportRead("study_sessions", () => getUserRows("study_sessions", user.id)),
    safeExportRead("timetable_entries", () => getUserRows("timetable_entries", user.id)),
    safeExportRead("topics", () => getUserRows("topics", user.id)),
    safeExportRead("transactions", () => getUserRows("transactions", user.id)),
    safeExportRead("user_achievements", () => getUserRows("user_achievements", user.id)),
    safeExportRead("user_profiles", () => getUserRows("user_profiles", user.id)),
  ]);
  const roommateBalances = await safeExportRead(
    "roommate_balances",
    async () => {
      const { data, error } = await supabase
        .from("roommate_balances")
        .select("*")
        .eq("user_id", user.id);
      if (error) throw error;
      return data;
    },
  );

  const [debtIds, expenseSplitIds, recurringExpenseIds] = await Promise.all([
    safeExportRead("debt settlement links", () => getUserRowIds("debts", user.id)),
    safeExportRead("expense split links", () => getUserRowIds("expense_splits", user.id)),
    safeExportRead("recurring expense links", () => getUserRowIds("recurring_expenses", user.id)),
  ]);
  const [debtSettlements, splitParticipants, recurringExpenseParticipants] =
    await Promise.all([
      debtIds === undefined
        ? undefined
        : safeExportRead("debt_settlements", () => getRelatedRows("debt_settlements", debtIds)),
      expenseSplitIds === undefined
        ? undefined
        : safeExportRead("split_participants", () => getSplitParticipants(expenseSplitIds)),
      recurringExpenseIds === undefined
        ? undefined
        : safeExportRead("recurring_expense_participants", () =>
            getRecurringExpenseParticipants(recurringExpenseIds)),
    ]);

  const exportedAt = new Date().toISOString();
  const exportedData: Record<string, unknown> = {
    local_data: getLocalData(),
  };
  const tableData: Array<[string, unknown[] | undefined]> = [
    ["assignments", assignments],
    ["calendar_events", calendarEvents],
    ["check_ins", checkIns],
    ["courses", courses],
    ["debts", debts],
    ["debt_settlements", debtSettlements],
    ["expense_splits", expenseSplits],
    ["split_participants", splitParticipants],
    ["financial_goals", financialGoals],
    ["locations", locations],
    ["monthly_budgets", monthlyBudgets],
    ["notes", notes],
    ["notification_history", notificationHistory],
    ["notification_preferences", notificationPreferences],
    ["planned_study_sessions", plannedStudySessions],
    ["push_subscriptions", pushSubscriptions],
    ["recurring_expenses", recurringExpenses],
    ["recurring_expense_participants", recurringExpenseParticipants],
    ["roommates", roommates],
    ["roommate_balances", roommateBalances],
    ["settlements", settlements],
    ["study_plans", studyPlans],
    ["study_session_logs", studySessionLogs],
    ["study_sessions", studySessions],
    ["timetable_entries", timetableEntries],
    ["topics", topics],
    ["transactions", transactions],
    ["user_achievements", userAchievements],
    ["user_profiles", userProfiles],
  ];
  tableData.forEach(([table, rows]) => {
    if (rows !== undefined) exportedData[table] = rows;
  });

  const payload = {
    exportedAt,
    user: { id: user.id, email: user.email },
    data: exportedData,
  };

  const timestamp = exportedAt.replace(/[:.]/g, "-");
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `academic-hub-data-${timestamp}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function deleteDebtSettlements(ids: string[]) {
  if (ids.length === 0) return;
  const { error } = await supabase
    .from("debt_settlements")
    .delete()
    .in("debt_id", ids);
  if (error) throw error;
}

async function deleteSplitParticipants(ids: string[]) {
  if (ids.length === 0) return;
  const { error } = await supabase
    .from("split_participants")
    .delete()
    .in("split_id", ids);
  if (error) throw error;
}

async function deleteRecurringExpenseParticipants(ids: string[]) {
  if (ids.length === 0) return;
  const { error } = await supabase
    .from("recurring_expense_participants")
    .delete()
    .in("recurring_expense_id", ids);
  if (error) throw error;
}

async function deleteAvatarFiles(userId: string) {
  const bucket = supabase.storage.from("avatars");
  const paths: string[] = [];
  let offset = 0;
  const pageSize = 1000;

  while (true) {
    const { data, error } = await bucket.list(userId, {
      limit: pageSize,
      offset,
    });
    if (error) throw error;

    paths.push(
      ...data
        .filter((file) => file.id !== null)
        .map((file) => `${userId}/${file.name}`),
    );
    if (data.length < pageSize) break;
    offset += data.length;
  }

  if (paths.length === 0) return;
  const { error } = await bucket.remove(paths);
  if (error) throw error;
}

function clearLocalData() {
  LOCAL_DATA_KEYS.forEach((key) => localStorage.removeItem(key));
}

export async function clearUserSavedData(): Promise<void> {
  const user = await getAuthenticatedUser();
  const failures: string[] = [];
  const [debtIds, expenseSplitIds, recurringExpenseIds] = await Promise.all([
    getUserRowIdsForClear("debts", user.id, failures),
    getUserRowIdsForClear("expense_splits", user.id, failures),
    getUserRowIdsForClear("recurring_expenses", user.id, failures),
  ]);

  const runStep = async (label: string, operation: () => Promise<void>) => {
    try {
      await operation();
    } catch (error) {
      if (isMissingTableError(error)) {
        console.warn(`Skipping ${label} wipe because the table does not exist.`);
        return;
      }
      if (isForeignKeyViolation(error)) {
        console.warn(`Continuing after a foreign-key edge case while clearing ${label}:`, error);
      } else {
        console.error(`Failed to clear ${label}:`, error);
      }
      failures.push(label);
    }
  };

  await runStep("split_participants", () =>
    deleteSplitParticipants(expenseSplitIds),
  );
  await runStep("recurring_expense_participants", () =>
    deleteRecurringExpenseParticipants(recurringExpenseIds),
  );
  await runStep("debt_settlements", () => deleteDebtSettlements(debtIds));
  await runStep("roommate_balances", clearRoommateBalances);

  // This read-only view clears automatically as its source rows are deleted.
  const deleteOrder: Array<[UserOwnedDataTable, (userId: string) => Promise<void>]> = [
    ["settlements", (userId) => deleteOwnedRows("settlements", userId)],
    ["expense_splits", (userId) => deleteOwnedRows("expense_splits", userId)],
    ["check_ins", (userId) => deleteOwnedRows("check_ins", userId)],
    ["study_session_logs", (userId) => deleteOwnedRows("study_session_logs", userId)],
    ["assignments", (userId) => deleteOwnedRows("assignments", userId)],
    ["calendar_events", (userId) => deleteOwnedRows("calendar_events", userId)],
    ["notes", (userId) => deleteOwnedRows("notes", userId)],
    ["study_plans", (userId) => deleteOwnedRows("study_plans", userId)],
    ["study_sessions", (userId) => deleteOwnedRows("study_sessions", userId)],
    ["timetable_entries", (userId) => deleteOwnedRows("timetable_entries", userId)],
    ["topics", (userId) => deleteOwnedRows("topics", userId)],
    ["debts", (userId) => deleteOwnedRows("debts", userId)],
    ["recurring_expenses", (userId) => deleteOwnedRows("recurring_expenses", userId)],
    ["locations", (userId) => deleteOwnedRows("locations", userId)],
    ["courses", (userId) => deleteOwnedRows("courses", userId)],
    ["roommates", (userId) => deleteOwnedRows("roommates", userId)],
    ["transactions", (userId) => deleteOwnedRows("transactions", userId)],
    ["monthly_budgets", (userId) => deleteOwnedRows("monthly_budgets", userId)],
    ["financial_goals", (userId) => deleteOwnedRows("financial_goals", userId)],
    ["notification_history", (userId) => deleteOwnedRows("notification_history", userId)],
    ["notification_preferences", (userId) => deleteOwnedRows("notification_preferences", userId)],
    ["planned_study_sessions", (userId) => deleteOwnedRows("planned_study_sessions", userId)],
    ["push_subscriptions", (userId) => deleteOwnedRows("push_subscriptions", userId)],
    ["user_achievements", (userId) => deleteOwnedRows("user_achievements", userId)],
    ["user_profiles", (userId) => deleteOwnedRows("user_profiles", userId)],
  ];

  for (const [table, deleteRows] of deleteOrder) {
    await runStep(table, () => deleteRows(user.id));
  }

  await runStep("avatar files", () => deleteAvatarFiles(user.id));
  await runStep("local saved data", async () => clearLocalData());

  if (failures.length > 0) {
    throw new Error(
      `Some saved data could not be cleared (${failures.join(", ")}). Please try again.`,
    );
  }
}
