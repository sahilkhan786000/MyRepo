import { create } from "zustand";
import { persist } from "zustand/middleware";

// ---------- Types ----------
interface Member {
  id: string;
  member_id: string;
  first_name: string;
  middle_name?: string;
  last_name?: string;
  email: string;
  phone: string;
  date_of_birth: string;
  gender: string;
  weight?: number;
  height_feet?: number;
  height_inches?: number;
  address?: string;
  blood_group?: string;
  medical_condition?: string;
  emergency_contact: any;
  goals?: string;
  referred_by?: string;
  package_name?: string;
  package_start_date?: string;
  package_end_date?: string;
  amount_paid?: number;
  balance?: number;
  notes?: string;
  personal_trainer_opted?: boolean;
  personal_trainer?: boolean;
  govt_id_type?: string;
  govt_id_num?: string;
  govt_id_attachment?: string;
  owner_id: string;
  rating?: number;
  created_at: string;
  cancellation_reason?: string;
  cancellation_date?: string;
  is_active?: boolean;
}

export interface Trainer {
  id: string;
  member_id: string;
  first_name: string;
  middle_name?: string | null;
  last_name?: string | null;
  email: string;
  phone: string;
  date_of_birth: string;
  gender: string;
  weight?: number | null;
  height_feet?: number | null;
  height_inches?: number | null;
  address?: string | null;
  blood_group?: string | null;
  govt_id_type: string;
  govt_id_num: string;
  govt_id_attachment?: File | null;
  specializations: string[];
  employment_type: string;
  past_experience?: string | null;
  certifications: string[];
  joined_date: string;
  rating: number;
  notes?: string | null;
  check_in_time?: string | null;
  is_on_duty: boolean;
  owner_id: string;
  session_fee: number;
  created_at: string;
}

interface Activity {
  id: string;
  name: string;
  description: string;
  duration_minutes: number;
  capacity: number;
  timing?: string;
  days?: string[];
  current_participants: number;
  is_active: boolean;
  trainers: string[];
  created_at: string;
}

interface Package {
  id: string;
  name: string;
  description: string;
  duration: number;
  custom_duration?: number;
  price: number;
  discount_percentage: number;
  subscribers: number;
  is_active: boolean;
  included_activities: string[];
  created_at: string;
}

interface Payment {
  id: string;
  member_id: string;
  member_name: string;
  member_phone: string;
  package_name?: string;
  amount: number;
  payment_mode: string[];
  transaction_date: string;
  payment_status: string;
  due_date: string;
  joining_date: string;
  balance: number;
  payment_direction: "credit" | "debit";
  description: string;
  payment_date: string;
  created_at: string;
}

interface PTLog {
  id: string;
  serial_number: string;
  member_id: string;
  member_name: string;
  personal_trainer_name: string;
  amount: number;
  joining_date: string;
  expiry_date: string;
  pt_pay_date: string;
  month: string;
  status: string;
  created_at: string;
  updated_at: string;
}

interface CheckIn {
  id: string;
  member_id?: string;
  trainer_id?: string;
  name: string;
  type: "member" | "trainer";
  check_in_time: string;
  check_out_time?: string;
  date: string;
  status: "checked_in" | "checked_out";
}

interface GymSettings {
  gym_name: string;
  email: string;
  phone: string;
  address: string;
  description: string;
  operating_hours: Array<{
    day: string;
    open_time: string;
    close_time: string;
    is_open: boolean;
  }>;
  location: {
    latitude: string;
    longitude: string;
    city: string;
    state: string;
    zip_code: string;
  };
  owner_info: Array<{
    name: string;
    email: string;
    phone: string;
    role: string;
  }>;
  gym_capacity: number;
  gym_size: string;
  sections: string[];
  facilities: string[];
}

interface Rating {
  id: string;
  member_id: string;
  rating: number;
  review?: string;
  created_at: string;
}

// ---------- Store Interfaces ----------
interface MemberStore {
  members: Member[];
  fetchMembers: () => Promise<void>;
  addMember: (member: Omit<Member, "id" | "created_at">) => void;
  updateMember: (id: string, updates: Partial<Member>) => void;
  deleteMember: (id: string) => void;
  getMemberByPhone: (phone: string) => Member | undefined;
  checkInMember: (id: string) => Promise<Member>;
  checkOutMember: (id: string) => Promise<Member>;
}

interface TrainerState {
  trainers: Trainer[];
  fetchTrainers: () => Promise<void>;
  addTrainer: (trainer: Partial<Trainer>, file: File | null) => Promise<void>;
  updateTrainer: (
    id: string,
    trainer: Partial<Trainer>,
    file: File | null
  ) => Promise<void>;
  deleteTrainer: (id: string) => Promise<void>;
  checkInTrainer: (id: string) => Promise<void>;
  checkOutTrainer: (id: string) => Promise<void>;
}

export const useTrainerStore = create<TrainerState>((set) => ({
  trainers: [],
  fetchTrainers: async () => {
    const response = await fetch("/api/trainers");
    const { data, error } = await response.json();
    if (error) throw new Error(error);
    set({ trainers: data });
  },
  addTrainer: async (trainer, file) => {
    const formData = new FormData();
    formData.append("trainer", JSON.stringify(trainer));
    if (file) formData.append("govt_id_attachment", file);
    const response = await fetch("/api/trainers", {
      method: "POST",
      body: formData,
    });
    const { data, error } = await response.json();
    if (error) throw new Error(error);
    set((state) => ({ trainers: [...state.trainers, data] }));
  },
  updateTrainer: async (id, trainer, file) => {
    const formData = new FormData();
    formData.append("trainer", JSON.stringify(trainer));
    if (file) formData.append("govt_id_attachment", file);
    const response = await fetch(`/api/trainers?id=${id}`, {
      method: "PUT",
      body: formData,
    });
    const { data, error } = await response.json();
    if (error) throw new Error(error);
    set((state) => ({
      trainers: state.trainers.map((t) => (t.id === id ? data : t)),
    }));
  },
  deleteTrainer: async (id) => {
    const response = await fetch(`/api/trainers?id=${id}`, {
      method: "DELETE",
    });
    const { error } = await response.json();
    if (error) throw new Error(error);
    set((state) => ({
      trainers: state.trainers.filter((t) => t.id !== id),
    }));
  },
  checkInTrainer: async (id) => {
    const response = await fetch(`/api/trainers/check-in?id=${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        is_on_duty: true,
        check_in_time: new Date().toISOString(),
      }),
    });
    const { data, error } = await response.json();
    if (error) throw new Error(error);
    set((state) => ({
      trainers: state.trainers.map((t) => (t.id === id ? data : t)),
    }));
  },
  checkOutTrainer: async (id) => {
    const response = await fetch(`/api/trainers/check-in?id=${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        is_on_duty: false,
        check_in_time: null,
      }),
    });
    const { data, error } = await response.json();
    if (error) throw new Error(error);
    set((state) => ({
      trainers: state.trainers.map((t) => (t.id === id ? data : t)),
    }));
  },
}));

interface TrainerStore {
  trainers: Trainer[];
  addTrainer: (trainer: Omit<Trainer, "id">) => void;
  updateTrainer: (id: string, updates: Partial<Trainer>) => void;
  deleteTrainer: (id: string) => void;
  checkInTrainer: (id: string) => void;
  checkOutTrainer: (id: string) => void;
}

interface ActivityStore {
  activities: Activity[];
  addActivity: (activity: Omit<Activity, "id" | "created_at">) => void;
  updateActivity: (id: string, updates: Partial<Activity>) => void;
  deleteActivity: (id: string) => void;
  toggleActivityStatus: (id: string) => void;
}

interface PackageStore {
  packages: Package[];
  addPackage: (pkg: Omit<Package, "id" | "created_at">) => void;
  updatePackage: (id: string, updates: Partial<Package>) => void;
  deletePackage: (id: string) => void;
  togglePackageStatus: (id: string) => void;
}

interface PaymentStore {
  payments: Payment[];
  addPayment: (payment: Omit<Payment, "id" | "created_at">) => void;
  updatePayment: (id: string, updates: Partial<Payment>) => void;
  deletePayment: (id: string) => void;
  getPaymentsByMember: (memberPhone: string) => Payment[];
  getTotalAmount: (filters?: {
    status?: string;
    direction?: "credit" | "debit";
  }) => number;
  setPayments: (payments: any[]) => void;
  getMonthlyRevenue: () => number;
  getPendingAmount: () => number;
}

interface PTLogStore {
  ptLogs: PTLog[];
  addPTLog: (log: Omit<PTLog, "id" | "created_at" | "updated_at">) => void;
  updatePTLog: (id: string, updates: Partial<PTLog>) => void;
  deletePTLog: (id: string) => void;
  duplicatePTLog: (id: string) => void;
  getTotalPTAmount: (filters?: {
    trainer?: string;
    month?: string;
    status?: string;
  }) => number;
}

interface CheckInStore {
  checkIns: CheckIn[];
  addCheckIn: (checkIn: Omit<CheckIn, "id">) => void;
  checkOut: (id: string) => void;
  getTodayCheckIns: () => CheckIn[];
  getCurrentlyPresent: () => CheckIn[];
  getCheckInHistory: (months: number) => CheckIn[];
}

interface SettingsStore {
  settings: GymSettings | null;
  updateSettings: (updates: Partial<GymSettings>) => void;
}

interface RatingStore {
  ratings: Rating[];
  addRating: (rating: Omit<Rating, "id" | "created_at">) => void;
  getRatingsByMember: (memberId: string) => Rating[];
  getAverageRating: (memberId: string) => number;
}

// ---------- Stores (no hardcoded data) ----------
export const useMemberStore = create<MemberStore>()(
  persist(
    (set, get) => ({
      members: [],
      fetchMembers: async () => {
        const response = await fetch("/api/members", { method: "GET" });
        const { data, error } = await response.json();
        if (error) throw new Error(error);
        set({ members: Array.isArray(data) ? data : [] });
      },
      addMember: (member) =>
        set((state) => ({
          members: [
            ...state.members,
            {
              ...member,
              id: Date.now().toString(),
              created_at: new Date().toISOString(),
            },
          ],
        })),
      updateMember: (id, updates) =>
        set((state) => ({
          members: state.members.map((m) =>
            m.id === id ? { ...m, ...updates } : m
          ),
        })),
      deleteMember: (id) =>
        set((state) => ({
          members: state.members.filter((m) => m.id !== id),
        })),
      getMemberByPhone: (phone) => get().members.find((m) => m.phone === phone),
      checkInMember: async (id: string) => {
        const response = await fetch(`/api/members/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ is_active: true }),
        });
        const { data, error } = await response.json();
        if (error) throw new Error(error);
        set((state) => ({
          members: state.members.map((m) => (m.id === id ? { ...m, ...data } : m)),
        }));
        return data as Member;
      },
      checkOutMember: async (id: string) => {
        const response = await fetch(`/api/members/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ is_active: false }),
        });
        const { data, error } = await response.json();
        if (error) throw new Error(error);
        set((state) => ({
          members: state.members.map((m) => (m.id === id ? { ...m, ...data } : m)),
        }));
        return data as Member;
      },
    }),
    { name: "member-store" }
  )
);

// export const useTrainerStore = create<TrainerStore>()(
//   persist(
//     (set) => ({
//       trainers: [],
//       addTrainer: (trainer) =>
//         set((state) => ({
//           trainers: [
//             ...state.trainers,
//             { ...trainer, id: Date.now().toString() },
//           ],
//         })),
//       updateTrainer: (id, updates) =>
//         set((state) => ({
//           trainers: state.trainers.map((t) =>
//             t.id === id ? { ...t, ...updates } : t
//           ),
//         })),
//       deleteTrainer: (id) =>
//         set((state) => ({
//           trainers: state.trainers.filter((t) => t.id !== id),
//         })),
//       checkInTrainer: (id) =>
//         set((state) => ({
//           trainers: state.trainers.map((t) =>
//             t.id === id
//               ? {
//                   ...t,
//                   is_on_duty: true,
//                   check_in_time: new Date().toISOString(),
//                 }
//               : t
//           ),
//         })),
//       checkOutTrainer: (id) =>
//         set((state) => ({
//           trainers: state.trainers.map((t) =>
//             t.id === id
//               ? { ...t, is_on_duty: false, check_in_time: undefined }
//               : t
//           ),
//         })),
//     }),
//     { name: "trainer-store" }
//   )
// );

export const useActivityStore = create<ActivityStore>()(
  persist(
    (set) => ({
      activities: [],
      addActivity: (activity) =>
        set((state) => ({
          activities: [
            ...state.activities,
            {
              ...activity,
              id: Date.now().toString(),
              created_at: new Date().toISOString(),
            },
          ],
        })),
      updateActivity: (id, updates) =>
        set((state) => ({
          activities: state.activities.map((a) =>
            a.id === id ? { ...a, ...updates } : a
          ),
        })),
      deleteActivity: (id) =>
        set((state) => ({
          activities: state.activities.filter((a) => a.id !== id),
        })),
      toggleActivityStatus: (id) =>
        set((state) => ({
          activities: state.activities.map((a) =>
            a.id === id ? { ...a, is_active: !a.is_active } : a
          ),
        })),
    }),
    { name: "activity-store" }
  )
);

export const usePackageStore = create<PackageStore>()(
  persist(
    (set) => ({
      packages: [],
      addPackage: (pkg) =>
        set((state) => ({
          packages: [
            ...state.packages,
            {
              ...pkg,
              id: Date.now().toString(),
              created_at: new Date().toISOString(),
            },
          ],
        })),
      updatePackage: (id, updates) =>
        set((state) => ({
          packages: state.packages.map((p) =>
            p.id === id ? { ...p, ...updates } : p
          ),
        })),
      deletePackage: (id) =>
        set((state) => ({
          packages: state.packages.filter((p) => p.id !== id),
        })),
      togglePackageStatus: (id) =>
        set((state) => ({
          packages: state.packages.map((p) =>
            p.id === id ? { ...p, is_active: !p.is_active } : p
          ),
        })),
    }),
    { name: "package-store" }
  )
);

export const usePaymentStore = create<PaymentStore>()(
  persist(
    (set, get) => ({
      payments: [],
      addPayment: (payment) =>
        set((state) => ({
          payments: [
            ...state.payments,
            {
              ...payment,
              id: Date.now().toString(),
              created_at: new Date().toISOString(),
            },
          ],
        })),
      updatePayment: (id, updates) =>
        set((state) => ({
          payments: state.payments.map((p) =>
            p.id === id ? { ...p, ...updates } : p
          ),
        })),
      deletePayment: (id) =>
        set((state) => ({
          payments: state.payments.filter((p) => p.id !== id),
        })),
      getPaymentsByMember: (memberPhone) =>
        get().payments.filter((p) => p.member_phone === memberPhone),
      getTotalAmount: (filters = {}) => {
        const { status, direction } = filters;
        const getStatus = (p: any) => (p.payment_status ?? p.status ?? "").toString();
        const getDirection = (p: any) => (p.payment_direction ?? p.direction ?? "").toString();
        return get()
          .payments.filter((p: any) => {
            if (status && getStatus(p).toLowerCase() !== status.toLowerCase()) return false;
            if (direction && getDirection(p) !== direction) return false;
            return true;
          })
          .reduce((sum: number, p: any) => sum + (p.amount ?? 0), 0);
      },
      setPayments: (incoming: any[]) =>
        set(() => ({
          // Store as-is to keep maximum compatibility; selectors handle field aliases.
          payments: Array.isArray(incoming) ? incoming : [],
        })),
      getMonthlyRevenue: () => {
        const now = new Date();
        const m = now.getMonth();
        const y = now.getFullYear();
        return get()
          .payments.filter((p: any) => {
            const direction = (p.payment_direction ?? p.direction) === "credit";
            const dateStr = p.joining_date ?? p.payment_date ?? p.created_on ?? p.transaction_date;
            if (!dateStr) return false;
            const d = new Date(dateStr);
            return direction && d.getMonth() === m && d.getFullYear() === y;
          })
          .reduce((sum: number, p: any) => sum + (p.amount ?? 0), 0);
      },
      getPendingAmount: () => {
        return get()
          .payments.filter((p: any) => {
            const status = (p.payment_status ?? p.status ?? "").toString().toLowerCase();
            const direction = (p.payment_direction ?? p.direction) === "credit";
            return status === "pending" && direction;
          })
          .reduce((sum: number, p: any) => sum + (p.amount ?? 0), 0);
      },
    }),
    { name: "payment-store" }
  )
);

export const usePTLogStore = create<PTLogStore>()(
  persist(
    (set, get) => ({
      ptLogs: [],
      addPTLog: (log) =>
        set((state) => ({
          ptLogs: [
            ...state.ptLogs,
            {
              ...log,
              id: Date.now().toString(),
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
          ],
        })),
      updatePTLog: (id, updates) =>
        set((state) => ({
          ptLogs: state.ptLogs.map((l) =>
            l.id === id
              ? { ...l, ...updates, updated_at: new Date().toISOString() }
              : l
          ),
        })),
      deletePTLog: (id) =>
        set((state) => ({
          ptLogs: state.ptLogs.filter((l) => l.id !== id),
        })),
      duplicatePTLog: (id) =>
        set((state) => {
          const original = state.ptLogs.find((l) => l.id === id);
          if (!original) return state;
          return {
            ptLogs: [
              ...state.ptLogs,
              {
                ...original,
                id: Date.now().toString(),
                serial_number: `PT${(state.ptLogs.length + 1)
                  .toString()
                  .padStart(3, "0")}`,
                joining_date: "",
                expiry_date: "",
                pt_pay_date: "",
                month: "",
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              },
            ],
          };
        }),
      getTotalPTAmount: (filters = {}) => {
        const { trainer, month, status } = filters;
        return get()
          .ptLogs.filter((l) => {
            if (trainer && l.personal_trainer_name !== trainer) return false;
            if (month && !l.month.includes(month)) return false;
            if (status && l.status !== status) return false;
            return true;
          })
          .reduce((sum, l) => sum + l.amount, 0);
      },
    }),
    { name: "pt-log-store" }
  )
);

export const useCheckInStore = create<CheckInStore>()(
  persist(
    (set, get) => ({
      checkIns: [],
      addCheckIn: (checkIn) =>
        set((state) => ({
          checkIns: [
            ...state.checkIns,
            { ...checkIn, id: Date.now().toString() },
          ],
        })),
      checkOut: (id) =>
        set((state) => ({
          checkIns: state.checkIns.map((c) =>
            c.id === id
              ? {
                  ...c,
                  check_out_time: new Date().toISOString(),
                  status: "checked_out",
                }
              : c
          ),
        })),
      getTodayCheckIns: () => {
        const today = new Date().toISOString().split("T")[0];
        return get().checkIns.filter((c) => c.date === today);
      },
      getCurrentlyPresent: () => {
        const today = new Date().toISOString().split("T")[0];
        return get().checkIns.filter(
          (c) => c.date === today && c.status === "checked_in"
        );
      },
      getCheckInHistory: (months) => {
        const cutoff = new Date();
        cutoff.setMonth(cutoff.getMonth() - months);
        const cutoffStr = cutoff.toISOString().split("T")[0];
        return get().checkIns.filter((c) => c.date >= cutoffStr);
      },
    }),
    { name: "checkin-store" }
  )
);

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      settings: null,
      updateSettings: (updates) =>
        set((state) => ({
          settings: state.settings
            ? { ...state.settings, ...updates }
            : (updates as GymSettings),
        })),
    }),
    { name: "settings-store" }
  )
);

export const useRatingStore = create<RatingStore>()(
  persist(
    (set, get) => ({
      ratings: [],
      addRating: (rating) =>
        set((state) => ({
          ratings: [
            ...state.ratings,
            {
              ...rating,
              id: Date.now().toString(),
              created_at: new Date().toISOString(),
            },
          ],
        })),
      getRatingsByMember: (memberId) =>
        get().ratings.filter((r) => r.member_id === memberId),
      getAverageRating: (memberId) => {
        const ratings = get().ratings.filter((r) => r.member_id === memberId);
        if (!ratings.length) return 0;
        return ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length;
      },
    }),
    { name: "rating-store" }
  )
);
