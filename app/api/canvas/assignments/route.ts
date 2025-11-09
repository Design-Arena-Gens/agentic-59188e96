import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { apiUrl, apiToken } = await request.json();

    if (!apiUrl || !apiToken) {
      return NextResponse.json({ error: 'Missing API URL or token' }, { status: 400 });
    }

    // Fetch courses first
    const coursesResponse = await fetch(`${apiUrl}/api/v1/courses?enrollment_state=active&per_page=100`, {
      headers: {
        'Authorization': `Bearer ${apiToken}`,
      },
    });

    if (!coursesResponse.ok) {
      return NextResponse.json({ error: 'Failed to fetch courses from Canvas' }, { status: coursesResponse.status });
    }

    const courses = await coursesResponse.json();

    // Fetch assignments for all courses
    const assignmentsPromises = courses.map(async (course: any) => {
      try {
        const assignmentsResponse = await fetch(
          `${apiUrl}/api/v1/courses/${course.id}/assignments?per_page=100`,
          {
            headers: {
              'Authorization': `Bearer ${apiToken}`,
            },
          }
        );

        if (assignmentsResponse.ok) {
          const assignments = await assignmentsResponse.json();
          return assignments.map((assignment: any) => ({
            ...assignment,
            course_name: course.name,
          }));
        }
        return [];
      } catch (error) {
        console.error(`Error fetching assignments for course ${course.id}:`, error);
        return [];
      }
    });

    const assignmentsArrays = await Promise.all(assignmentsPromises);
    const allAssignments = assignmentsArrays.flat();

    // Filter for upcoming assignments
    const upcomingAssignments = allAssignments.filter((a: any) => {
      if (!a.due_at) return false;
      const dueDate = new Date(a.due_at);
      return dueDate >= new Date();
    });

    return NextResponse.json(upcomingAssignments);
  } catch (error) {
    console.error('Canvas API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
