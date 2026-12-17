import type { Language } from '@/lib/jutge_api_client'

export function humanLanguageMenuLabel(language: Language): string {
    const own = language.own_name.trim()
    if (own && own !== language.eng_name) {
        return `${language.eng_name} (${own})`
    }
    return language.eng_name
}

export function buildJutgeAiResponseLanguagePrompt(language: Language): string {
    return `Please respond in ${language.eng_name} (Jutge language \`${language.language_id}\`). Use that language for all following assistant messages unless I ask otherwise.`
}

export function jutgeAiResponseLanguageDisplayLabel(language: Language): string {
    return `Respond in ${humanLanguageMenuLabel(language)}`
}