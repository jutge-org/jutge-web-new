/**
 * Strip the largest common leading whitespace from every non-empty line.
 * Quiz YAML literals often indent question text; without this, markdown treats
 * 4+ spaces as an indented code block and inline fences stop working.
 */
export function dedentMarkdown(text: string): string {
    const lines = text.split('\n')
    let minIndent: number | null = null

    for (const line of lines) {
        if (line.trim().length === 0) {
            continue
        }
        const indent = /^(\s*)/.exec(line)?.[1]?.length ?? 0
        if (minIndent === null || indent < minIndent) {
            minIndent = indent
        }
    }

    if (!minIndent) {
        return text
    }

    return lines
        .map((line) => (line.length >= minIndent ? line.slice(minIndent) : line))
        .join('\n')
}