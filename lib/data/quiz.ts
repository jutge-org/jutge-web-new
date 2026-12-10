import { getCurrentClient } from '@/lib/data/auth'
import type { QuizAttempt, QuizAnswersIn, QuizOverview } from '@/lib/jutge_api_client'

export async function fetchQuizOverview(problem_id: string): Promise<QuizOverview | null> {
    try {
        const client = await getCurrentClient()
        return await client.student.quizzes.overview(problem_id)
    } catch {
        return null
    }
}

export async function startQuizAttempt(problem_id: string): Promise<string | null> {
    try {
        const client = await getCurrentClient()
        const result = await client.student.quizzes.start(problem_id)
        return result.submission_id
    } catch {
        return null
    }
}

export async function fetchQuizAttempt(problem_id: string, submission_id: string): Promise<QuizAttempt | null> {
    try {
        const client = await getCurrentClient()
        return await client.student.quizzes.get({ problem_id, submission_id })
    } catch {
        return null
    }
}

export async function saveQuizAttempt(input: QuizAnswersIn): Promise<QuizAttempt | null> {
    try {
        const client = await getCurrentClient()
        return await client.student.quizzes.save(input)
    } catch {
        return null
    }
}

export async function submitQuizAttempt(input: QuizAnswersIn): Promise<QuizAttempt | null> {
    try {
        const client = await getCurrentClient()
        return await client.student.quizzes.submit(input)
    } catch {
        return null
    }
}