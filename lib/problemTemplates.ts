/** Templates that only make sense as files, such as `public.tar`. */
const BINARY_TEMPLATE_EXTENSIONS = new Set(['tar', 'tgz', 'gz', 'zip', 'jar', 'pdf', 'png', 'jpg', 'jpeg', 'gif'])

export function templateExtension(template: string): string | null {
    const dot = template.lastIndexOf('.')
    return dot === -1 ? null : template.slice(dot + 1).toLowerCase()
}

export function isTextTemplate(template: string): boolean {
    const extension = templateExtension(template)
    return extension === null || !BINARY_TEMPLATE_EXTENSIONS.has(extension)
}

/** The text of a template, or null when its content is not text. */
export function decodeTemplateText(data: Uint8Array): string | null {
    if (data.includes(0)) return null
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(data)
    } catch {
        // Some old problems are encoded in Latin-1.
        return new TextDecoder('windows-1252').decode(data)
    }
}
