import { MAKE_PRO2_COMPILER_ID } from '@/lib/makePro2SourceCode'

export const MAKE_PRO2_TAR_CONTENT_TYPE = 'application/x-tar'

export type SubmissionSourceDownload = {
    bodyBase64: string
    contentType: string
    filename: string
}

export function buildMakePro2SourceDownload(codeB64: string, filename: string): SubmissionSourceDownload {
    return {
        bodyBase64: codeB64,
        contentType: MAKE_PRO2_TAR_CONTENT_TYPE,
        filename,
    }
}

export function submissionSourceDownloadForCompiler(
    codeB64: string,
    compilerId: string,
    filename: string,
): SubmissionSourceDownload | undefined {
    if (compilerId !== MAKE_PRO2_COMPILER_ID) {
        return undefined
    }

    return buildMakePro2SourceDownload(codeB64, filename)
}

export function blobFromSubmissionSourceDownload(download: SubmissionSourceDownload): Blob {
    const binary = atob(download.bodyBase64)
    const bytes = new Uint8Array(binary.length)

    for (let index = 0; index < binary.length; index += 1) {
        bytes[index] = binary.charCodeAt(index)
    }

    return new Blob([bytes], { type: download.contentType })
}