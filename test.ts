import { JutgeApiClient } from './lib/jutge_api_client'

const email = process.env.JUTGE_EMAIL?.trim()
const password = process.env.JUTGE_PASSWORD

if (!email || !password) {
    console.error('Set JUTGE_EMAIL and JUTGE_PASSWORD in the environment.')
    process.exit(1)
}

const client = new JutgeApiClient()

const readies = await client.auth.getReadyExams({ email, password })

console.log(readies.exams)
console.log(readies.exams.length)
