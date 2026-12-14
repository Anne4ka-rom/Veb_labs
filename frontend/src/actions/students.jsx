'use server';

import { revalidateTag } from 'next/cache';

export async function invalidateStudents(id) {
    revalidateTag('students');
    if (id) revalidateTag(`student-${id}`);
}