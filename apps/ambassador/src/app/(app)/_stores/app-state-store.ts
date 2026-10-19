import { create } from 'zustand'

type AppState = {
  age?: string
  gender?: string
  questionCategory?: string
  patientId?: string
  setAge: (age?: string) => void
  setGender: (gender?: string) => void
  setQuestionCategory: (category?: string) => void
  setPatientId: (patientId?: string) => void
  answers: Record<string, number>
  setAnswer: (questionId: string, answer: number) => void
  resetAnswers: () => void
}

export const useAppStore = create<AppState>((set) => ({
  age: undefined,
  gender: undefined,
  questionCategory: undefined,
  patientId: undefined,
  setAge: (age) => set({ age }),
  setGender: (gender) => set({ gender }),
  setQuestionCategory: (category) => set({ questionCategory: category }),
  answers: {},
  setAnswer: (questionId, answer) =>
    set((state) => ({
      answers: {
        ...state.answers,
        [questionId]: answer,
      },
    })),
  setPatientId: (patientId) => set({ patientId }),
  resetAnswers: () => set({ answers: {} }),
}))
