# User guide

USTED LearnAI has three kinds of account. Everyone signs up as a **student**; an admin can then make someone a **lecturer** or an **admin**.

- [Signing up and logging in](#signing-up-and-logging-in)
- [Students](#students)
- [Lecturers](#lecturers)
- [Admins](#admins)
- [Points, levels and badges](#points-levels-and-badges)
- [Public pages](#public-pages)

All dates and times are shown in Ghana time (GMT).

## Signing up and logging in

**Sign up** (`/signup`) asks for full name, student ID, email and password. Student IDs are 4–20 characters of letters, numbers, `/`, `.` or `-`, and each ID can only be registered once. A confirmation email is sent before the first login.

**Log in** (`/login`) accepts either the email address or the student ID, plus the password. Accounts created before student IDs existed log in with their email until an admin adds an ID.

**Forgot password** (`/forgot-password`) emails a reset link that opens `/reset-password`.

## Students

The bottom bar on every student page has five tabs: Home, Courses, Messages, Ranks and Profile.

### Home (`/dashboard`)
- Level, XP and progress to the next level
- Daily streak, and whether today's lesson is done
- **Your next step**: one button to continue the next unfinished lesson
- **Due soon**: up to three assignments not handed in yet, soonest first
- **Revise this next**: lessons where the best quiz score is under 60%
- Course progress and badges
- The **bell** (top right) opens notifications; the number shows how many are unread

### Courses (`/courses`)
Browse published courses and enrol with one click. A course page shows the outline, your progress, a **Continue** button and **Message your lecturer**. Once enrolled you also see:
- **Assignments**, each with its status: due soon, deadline passed, handed in, late, or the grade
- A **certificate** banner once every lesson is complete

### Lessons
Each lesson can have text, a YouTube video and a quiz.
- **Complete lesson** records your progress and pays XP once.
- **Quiz**: multiple choice, up to 10 questions. 60% or more is a pass. You can retake it.
- **AI tutor**: ask questions about the lesson (3–500 characters). It answers using the lesson's content. Limit: 15 questions a day.

### Assignments
Open an assignment from the course page, the dashboard or a notification.
- Read the instructions, deadline and how many points it's out of.
- Hand in typed text, a file, or both. Files: PDF, Word, PowerPoint, Excel, text, PNG/JPEG or zip, up to 10 MB.
- You can change your submission until it's graded.
- Handing in on time earns +15 XP. If the lecturer accepts late work it's marked **late**; otherwise the assignment closes at the deadline.
- Once graded you see the grade and the lecturer's feedback.

### Messages (`/messages`)
One private conversation per course with its lecturer. Messages arrive instantly, show **Sent** / **Seen**, and work on phones. Press Enter to send, Shift+Enter for a new line.

### Notifications (`/notifications`)
Lecturer replies, new assignments, grades and certificates. Tap one to open it; **Mark all as read** clears the list.

### Ranks (`/leaderboard`)
Top students by XP this week or of all time. Names show as first name and last initial. You always see your own position.

### Profile (`/profile`)
Account details, **My certificates**, and sign out.

### Certificates
Issued automatically when you finish every lesson in a course. The certificate page has **Download PDF** (choose "Save as PDF" in the print window) and **Copy share link**. Anyone with the link or ID can check it's genuine.

## Lecturers

Lecturers work in the **Teaching studio** (`/lecturer`), with a sidebar on desktop and tabs on phones: My courses, Messages, Notifications and New course.

### My courses (`/lecturer`)
Summary numbers (courses, students, lessons, unread messages), a card per course with a suggested next step, and the latest student messages.

### Building a course
1. **New course**: title (3–120 characters) and description. Courses start as drafts that only you can see.
2. In the **course editor**, add modules, then lessons in each module. A lesson has a title, text, an optional YouTube link, and an optional quiz.
3. Quizzes: add questions by hand, or use the **AI question studio** (**Create a quiz draft**) to draft questions from the lesson text, then review, edit and save the ones you want. Limit: 10 AI drafts a day.
4. The **publishing checklist** shows what's missing. **Publish** makes the course visible in the catalogue. Unpublishing asks for confirmation.

### Students (`/lecturer/courses/[id]/students`)
Every enrolled student with name, student ID and email (copy and email buttons), progress, last active date, average quiz score and XP. Search, sort and download as CSV. A **Might need a check-in** panel lists up to six students who haven't been active in the past week, with a button to message them.

### Assignments (`/lecturer/courses/[id]/assignments`)
- **Create** with a title, instructions, an optional deadline (Ghana time), the maximum points (1–1000), whether to accept late work, and whether to publish now. Publishing notifies every enrolled student.
- The list shows how many students handed in and how many are waiting to be graded.
- Open an assignment to see the counts (handed in, to grade, graded, average), submissions oldest first, and who hasn't handed in.
- **Grade** each submission with points and optional feedback. The student is notified. You can change a grade later.
- Edit, unpublish or delete from the same page. Deleting removes the submissions and grades.

### Messages (`/lecturer/messages`)
All conversations with students, newest first, with unread counts. You can start a conversation from the Students page.

## Admins

The **Admin** area (`/admin`): Overview, Users, Add account and Courses, plus **Export CSV**.

- **Overview**: totals for students, lecturers, courses and enrolments, recent learning activity, new accounts and AI usage.
- **Users**: search by name, email or student ID and filter by role. A user's page shows their details and lets you:
  - change their role (student, lecturer or admin). Granting or removing admin asks for confirmation.
  - for students: enrol them in a published course, or remove an enrolment.
- **Add account**: create a student, lecturer or admin directly with a password (a **Generate** button makes one). Students need a student ID. The account can log in immediately; **Copy login details** gives you the text to pass on.
- **Courses**: every course with All / Published / Draft tabs. Publish, unpublish or move a course to another lecturer.
- **Export CSV**: every student with their student ID and progress.

Admins can also open any lecturer page and edit any course.

## Points, levels and badges

| Action | XP | Paid |
| --- | --- | --- |
| Complete a lesson | 10 | once per lesson |
| Finish every lesson in a course | 50 | once per course |
| Pass a quiz (60%+) | 20 | once per quiz |
| Perfect quiz score | 10 | once per quiz |
| Hand in an assignment on time | 15 | once per assignment |

**Level** = ⌊√(XP ÷ 25)⌋ + 1, so level 2 needs 25 XP, level 3 needs 100, level 4 needs 225, and so on. Level titles: Rookie, Explorer, Scholar, Achiever, Expert, Master, then Legend from level 7.

**Streak**: days in a row with a completed lesson or quiz, counted in Ghana time.

**Badges**

| Badge | How to earn it |
| --- | --- |
| 🌱 First Steps | Complete your first lesson |
| 📚 Bookworm | Complete 10 lessons |
| 🔥 On a Roll | 3-day streak |
| ⚡ Week Warrior | 7-day streak |
| 💯 Century | Earn 100 XP |
| 🚀 High Flyer | Reach level 5 |
| 🏆 Course Champion | Finish a whole course |
| 🎯 Quiz Ace | Perfect score on a quiz |
| 🧠 Quiz Master | Pass 5 quizzes |

## Public pages

These work without logging in:
- `/`: the landing page
- `/login`, `/signup`, `/forgot-password`
- `/verify`: type a certificate ID (like `USTED-1A2B3-C4D5E`) to check it
- `/certificates/[ID]`: the certificate itself
