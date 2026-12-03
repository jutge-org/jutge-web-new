'use client'

import { fetchSupervisionCourseStudents } from '@/lib/data/supervisionActions'
import { CommandSearchInput } from '@/components/CommandSearchInput'
import { CourseIconImage } from '@/components/courses/CourseIconImage'
import { ProfileFormRow } from '@/components/profile/ProfileFormRow'
import SmoothButton from '@/components/smoothui/smooth-button'
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandItem,
    CommandList,
    CommandSeparator,
} from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useSupervisionCoursePreference } from '@/hooks/use-supervision-course-preference'
import { useSupervisionStudentPreference } from '@/hooks/use-supervision-student-preference'
import { Input } from '@/components/ui/input'
import {
    adminSupervisionHref,
    EXAM_SUPERVISION_ROSTER_KEY,
    supervisionHref,
    type SupervisionCourseOption,
    type SupervisionStudentOption,
} from '@/lib/supervision'
import { includesForSearch } from '@/lib/utils'
import { fetchSupervisionStudentProfile } from '@/lib/data/supervision'
import { ChevronsUpDownIcon, CrownIcon, EyeIcon } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'

type SupervisionFormProps = {
    userId: string
    courses: SupervisionCourseOption[] | null
}

type StudentOption = SupervisionStudentOption

function formatStudentLabel(student: StudentOption): string {
    return student.name ? `${student.name} (${student.email})` : student.email
}

function CourseCombobox({
    courses,
    value,
    onValueChange,
    disabled,
    placeholder,
}: {
    courses: SupervisionCourseOption[]
    value: string
    onValueChange: (courseKey: string) => void
    disabled?: boolean
    placeholder: string
}) {
    const [open, setOpen] = useState(false)
    const [search, setSearch] = useState('')

    const selectedCourse = courses.find((course) => course.courseKey === value)
    const filteredCourses = useMemo(() => {
        if (!search.trim()) {
            return courses
        }

        return courses.filter(
            (course) => includesForSearch(course.title, search) || includesForSearch(course.courseKey, search),
        )
    }, [courses, search])
    const activeCourses = filteredCourses.filter((course) => !course.archived)
    const archivedCourses = filteredCourses.filter((course) => course.archived)

    function renderCourseItem(course: SupervisionCourseOption) {
        return (
            <CommandItem
                key={course.courseKey}
                value={course.courseKey}
                onSelect={() => {
                    onValueChange(course.courseKey)
                    setOpen(false)
                    setSearch('')
                }}
            >
                <CourseIconImage iconUrl={course.iconUrl} size="xs" className="rounded" />
                <span className="truncate">{course.title}</span>
            </CommandItem>
        )
    }

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <SmoothButton
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    aria-label="Select course"
                    disabled={disabled}
                    className="w-full justify-between font-normal"
                    suffix={<ChevronsUpDownIcon className="size-4 shrink-0 opacity-50" aria-hidden />}
                >
                    <span className="flex min-w-0 items-center gap-2">
                        {selectedCourse ? (
                            <CourseIconImage iconUrl={selectedCourse.iconUrl} size="xs" className="rounded" />
                        ) : null}
                        <span className="truncate">{selectedCourse?.title ?? placeholder}</span>
                    </span>
                </SmoothButton>
            </PopoverTrigger>
            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                <Command shouldFilter={false}>
                    <CommandSearchInput placeholder="Search courses…" value={search} onValueChange={setSearch} />
                    <CommandList>
                        <CommandEmpty>No matching courses found.</CommandEmpty>
                        {activeCourses.length > 0 ? (
                            <CommandGroup>{activeCourses.map(renderCourseItem)}</CommandGroup>
                        ) : null}
                        {activeCourses.length > 0 && archivedCourses.length > 0 ? <CommandSeparator /> : null}
                        {archivedCourses.length > 0 ? (
                            <CommandGroup heading="Archived courses">
                                {archivedCourses.map(renderCourseItem)}
                            </CommandGroup>
                        ) : null}
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    )
}

function StudentCombobox({
    students,
    value,
    onValueChange,
    disabled,
    placeholder,
}: {
    students: StudentOption[]
    value: string
    onValueChange: (email: string) => void
    disabled: boolean
    placeholder: string
}) {
    const [open, setOpen] = useState(false)
    const [search, setSearch] = useState('')

    const selectedStudent = students.find((student) => student.email === value)
    const filteredStudents = useMemo(() => {
        if (!search.trim()) {
            return students
        }

        return students.filter(
            (student) =>
                includesForSearch(student.name, search) ||
                includesForSearch(student.email, search) ||
                includesForSearch(formatStudentLabel(student), search),
        )
    }, [students, search])

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <SmoothButton
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    aria-label="Select student"
                    disabled={disabled}
                    className="w-full justify-between font-normal"
                    suffix={<ChevronsUpDownIcon className="size-4 shrink-0 opacity-50" aria-hidden />}
                >
                    <span className="truncate">
                        {selectedStudent ? formatStudentLabel(selectedStudent) : placeholder}
                    </span>
                </SmoothButton>
            </PopoverTrigger>
            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                <Command shouldFilter={false}>
                    <CommandSearchInput placeholder="Search students…" value={search} onValueChange={setSearch} />
                    <CommandList>
                        <CommandEmpty>No matching students found.</CommandEmpty>
                        <CommandGroup>
                            {filteredStudents.map((student) => (
                                <CommandItem
                                    key={student.email}
                                    value={student.email}
                                    onSelect={() => {
                                        onValueChange(student.email)
                                        setOpen(false)
                                        setSearch('')
                                    }}
                                >
                                    <span className="truncate">{formatStudentLabel(student)}</span>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    )
}

export function SupervisionForm({ userId, courses }: SupervisionFormProps) {
    const loadingCourses = courses === null
    const courseOptions = courses ?? []
    const [courseKey, setCourseKey] = useSupervisionCoursePreference(userId, courseOptions)
    const [students, setStudents] = useState<StudentOption[]>([])
    const [studentEmail, setStudentEmail] = useSupervisionStudentPreference(userId, courseKey, students)
    const [loadingStudents, setLoadingStudents] = useState(false)

    useEffect(() => {
        if (!courseKey) {
            setStudents([])
            return
        }

        let cancelled = false
        setStudents([])
        setLoadingStudents(true)

        void fetchSupervisionCourseStudents(courseKey)
            .then((nextStudents) => {
                if (!cancelled) {
                    setStudents(nextStudents)
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoadingStudents(false)
                }
            })

        return () => {
            cancelled = true
        }
    }, [courseKey])

    const coursePlaceholder = loadingCourses ? 'Loading courses…' : 'Select a course…'

    const studentPlaceholder = loadingCourses
        ? 'Loading courses…'
        : !courseKey
            ? 'Select a course first'
            : loadingStudents
                ? 'Loading students…'
                : students.length === 0
                    ? 'No students in this course'
                    : 'Select a student…'

    const superviseHref = courseKey && studentEmail ? supervisionHref(courseKey, studentEmail) : null

    return (
        <section className="flex justify-center rounded-xl border border-border bg-card shadow-xs">
            <form
                className="mb-3 w-full max-w-4xl px-6 py-4"
                onSubmit={(event) => {
                    event.preventDefault()
                }}
            >
                <ProfileFormRow label="Course">
                    <CourseCombobox
                        courses={courseOptions}
                        value={courseKey}
                        onValueChange={setCourseKey}
                        disabled={loadingCourses}
                        placeholder={coursePlaceholder}
                    />
                </ProfileFormRow>
                <ProfileFormRow label="Student">
                    <StudentCombobox
                        students={students}
                        value={studentEmail}
                        onValueChange={setStudentEmail}
                        disabled={loadingCourses || !courseKey || loadingStudents || students.length === 0}
                        placeholder={studentPlaceholder}
                    />
                </ProfileFormRow>
                <div className="grid gap-3 pt-2 sm:grid-cols-[10rem_1fr] sm:gap-4">
                    <div className="hidden sm:block" />
                    <div className="min-w-0">
                        {superviseHref ? (
                            <SmoothButton
                                asChild
                                color="accent"
                                variant="candy"
                                className="w-full gap-2"
                                prefix={<EyeIcon className="size-4" aria-hidden />}
                            >
                                <Link href={superviseHref}>Supervise</Link>
                            </SmoothButton>
                        ) : (
                            <SmoothButton
                                type="button"
                                color="accent"
                                variant="candy"
                                disabled
                                className="w-full gap-2"
                                prefix={<EyeIcon className="size-4" aria-hidden />}
                            >
                                Supervise
                            </SmoothButton>
                        )}
                    </div>
                </div>
            </form>
        </section>
    )
}

type ExamSupervisionFormProps = {
    userId: string
    students: SupervisionStudentOption[] | null
}

export function AdminSupervisionForm() {
    const router = useRouter()
    const [email, setEmail] = useState('')
    const [checking, setChecking] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const trimmedEmail = email.trim()
    const emailLooksValid = trimmedEmail.includes('@')
    const errorId = 'admin-supervision-email-error'

    async function handleSupervise() {
        if (!emailLooksValid || checking) {
            return
        }

        setChecking(true)
        setError(null)

        const profile = await fetchSupervisionStudentProfile('', trimmedEmail, 'admin')
        setChecking(false)

        if (!profile) {
            setError('No student found with this email.')
            return
        }

        router.push(adminSupervisionHref(trimmedEmail))
    }

    return (
        <section className="flex justify-center rounded-xl border border-border bg-card shadow-xs">
            <form
                className="mb-3 w-full max-w-4xl px-6 py-4"
                onSubmit={(event) => {
                    event.preventDefault()
                    void handleSupervise()
                }}
            >
                <ProfileFormRow label="Student email" htmlFor="admin-supervision-email">
                    <Input
                        id="admin-supervision-email"
                        type="email"
                        name="email"
                        autoComplete="email"
                        spellCheck={false}
                        value={email}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? errorId : undefined}
                        onChange={(event) => {
                            setEmail(event.target.value)
                            if (error) {
                                setError(null)
                            }
                        }}
                        placeholder="student@example.com"
                    />
                </ProfileFormRow>
                {error ? (
                    <div className="grid gap-2 py-1 sm:grid-cols-[10rem_1fr] sm:gap-4">
                        <div className="hidden sm:block" />
                        <p id={errorId} role="alert" className="text-sm text-destructive">
                            {error}
                        </p>
                    </div>
                ) : null}
                <div className="grid gap-3 pt-2 sm:grid-cols-[10rem_1fr] sm:gap-4">
                    <div className="hidden sm:block" />
                    <div className="min-w-0">
                        <SmoothButton
                            type="button"
                            color="accent"
                            variant="candy"
                            disabled={!emailLooksValid}
                            loading={checking}
                            className="w-full gap-2"
                            prefix={<CrownIcon className="size-4" aria-hidden />}
                            onClick={() => void handleSupervise()}
                        >
                            Supervise
                        </SmoothButton>
                    </div>
                </div>
            </form>
        </section>
    )
}

export function ExamSupervisionForm({ userId, students }: ExamSupervisionFormProps) {
    const loadingStudents = students === null
    const studentOptions = students ?? []
    const [studentEmail, setStudentEmail] = useSupervisionStudentPreference(
        userId,
        EXAM_SUPERVISION_ROSTER_KEY,
        studentOptions,
    )
    const studentPlaceholder = loadingStudents
        ? 'Loading participants…'
        : studentOptions.length === 0
            ? 'No participants in this exam'
            : 'Select a participant…'

    const superviseHref = studentEmail ? supervisionHref('', studentEmail, 'exam') : null

    return (
        <section className="flex justify-center rounded-xl border border-border bg-card shadow-xs">
            <form
                className="mb-3 w-full max-w-4xl px-6 py-4"
                onSubmit={(event) => {
                    event.preventDefault()
                }}
            >
                <ProfileFormRow label="Participant">
                    <StudentCombobox
                        students={studentOptions}
                        value={studentEmail}
                        onValueChange={setStudentEmail}
                        disabled={loadingStudents || studentOptions.length === 0}
                        placeholder={studentPlaceholder}
                    />
                </ProfileFormRow>
                <div className="grid gap-3 pt-2 sm:grid-cols-[10rem_1fr] sm:gap-4">
                    <div className="hidden sm:block" />
                    <div className="min-w-0">
                        {superviseHref ? (
                            <SmoothButton
                                asChild
                                color="accent"
                                variant="candy"
                                className="w-full gap-2"
                                prefix={<EyeIcon className="size-4" aria-hidden />}
                            >
                                <Link href={superviseHref}>Supervise</Link>
                            </SmoothButton>
                        ) : (
                            <SmoothButton
                                type="button"
                                color="accent"
                                variant="candy"
                                disabled
                                className="w-full gap-2"
                                prefix={<EyeIcon className="size-4" aria-hidden />}
                            >
                                Supervise
                            </SmoothButton>
                        )}
                    </div>
                </div>
            </form>
        </section>
    )
}
