# MERGE CONFLICT RESOLUTION REPORT — Student Management Backend 2026

**Resolution Date:** 2026-12-07  
**Affected Working Copy:** `c:\Users\user\Desktop\studentmanagementbackend` (Git merge between local `HEAD` commit `d4c9d0c` and incoming `origin/master` commit `b8ae5bc`)  
**Note:** Per project instructions, all conflicts were resolved in the working files without committing or pushing to GitHub.

---

## 1. Files Containing Unresolved Merge Conflicts (`7` Unmerged Paths)

| # | File Path | Git Status | Conflict Locations |
|---|---|---|---|
| 1 | `backend/app/crud/user.py` | Both modified | Lines `74–86` |
| 2 | `src/app/(auth)/login.tsx` | Both modified | Lines `64–69`, `170–192` |
| 3 | `src/app/(auth)/register.tsx` | Both modified | Lines `116–120` |
| 4 | `src/app/(auth)/welcome.tsx` | Both added | Entire file was `0` bytes (empty) |
| 5 | `src/context/AuthContext.tsx` | Both modified | Lines `6–18`, `78–96`, `123–135` |
| 6 | `src/services/api.ts` | Both modified | Lines `16–19`, `29–85`, `95–118`, `123–164`, `190–199`, `227–231`, `269–289`, `300–306` |
| 7 | `src/types/index.ts` | Both modified | Lines `13–21`, `31–46`, `137–157` |

*(Additionally, `src/app/_layout.tsx` was already clean in the working tree with no conflict markers.)*

---

## 2. Exact Conflicts Found & How Each Was Resolved

### 1. `backend/app/crud/user.py` (Lines 74–86)
- **HEAD (`d4c9d0c`)**: Popped `"password"` into `new_password` and hashed it if non-empty.
- **Incoming (`b8ae5bc`)**: Popped `"password"` into `password` and hashed it if non-empty.
- **Resolution**: Kept the clean `password = updates.pop("password", None)` implementation and removed all conflict markers.

### 2. `src/app/(auth)/login.tsx` (Lines 64–69, 170–192)
- **HEAD (`d4c9d0c`)**: Rendered `<BannerNotice type="error" message={error} onDismiss={() => setError(null)} />` and defined `forgotLinkWrap` / `forgotLink` styles for the "Forgot password?" modal trigger.
- **Incoming (`b8ae5bc`)**: Rendered `{sessionNotice ? <Text style={styles.noticeText}>{sessionNotice}</Text> : null}` and `{error ? <Text style={styles.errorText}>{error}</Text> : null}` along with `noticeText` / `errorText` styles.
- **Resolution**: Combined both safely using `BannerNotice` for both `sessionNotice` (`type="info"` with `onDismiss={clearSessionNotice}`) and `error` (`type="error"` with `onDismiss={() => setError(null)}`), while preserving `forgotLinkWrap`, `forgotLink`, the `Password Reset` modal, and the `Configure API Server URL` link.

### 3. `src/app/(auth)/register.tsx` (Lines 116–120)
- **HEAD (`d4c9d0c`)**: `Note: Public administrator registration is permitted only for initial system setup.`
- **Incoming (`b8ae5bc`)**: `Note: Public administrator registration is permitted only for initial setup. Teacher accounts are created by an Administrator.`
- **Resolution**: Selected the incoming text so users know Teacher accounts are created by an Administrator, while preserving `HEAD`'s `BannerNotice` and `confirmPassword` validation.

### 4. `src/app/(auth)/welcome.tsx` (`both added` — 0 bytes)
- **Conflict**: Git left `welcome.tsx` empty (`0` bytes) during the `both added` conflict between `HEAD` (feature cards + `API_BASE_URL`) and `b8ae5bc` (`UNIVERSITY PORTAL 2026` badge, `Admin, Teacher, Student` roles, and `Settings` link).
- **Resolution**: Restored `WelcomeScreen` combining the structured feature cards (`Admin, Teacher, Student` RBAC, Student Directory, Live MySQL Sync), `Sign In` / `Create Account` buttons, and a `useFocusEffect`-refreshed Server URL Settings link.

### 5. `src/context/AuthContext.tsx` (Lines 6–18, 78–96, 123–135)
- **HEAD (`d4c9d0c`)**: Used `@/services/tokenStorage` (`saveAccessToken`, `getAccessToken`, `clearAccessToken`) with JWT expiry checks and `setUnauthorizedListener`; named startup effect `bootstrap()`.
- **Incoming (`b8ae5bc`)**: Used `AsyncStorage` directly with `TOKEN_STORAGE_KEY`, `registerUnauthorizedHandler(handleUnauthorized)` (which sets `sessionNotice`), and named startup effect `restoreSession()`—creating an undefined `bootstrap()` call at line 106 when partially merged.
- **Resolution**: Unified on `tokenStorage` (`saveAccessToken`, `getAccessToken`, `clearAccessToken`) **and** `registerUnauthorizedHandler(handleUnauthorized)` so expired/401 responses both clear the token and populate `sessionNotice`, and fixed the startup `bootstrap()` call.

### 6. `src/services/api.ts` (8 Conflict Blocks)
- **HEAD (`d4c9d0c`)**: Implemented `resolveDefaultApiBaseUrl()` (automatic Android emulator `10.0.2.2` and Expo Go `Constants.expoConfig?.hostUri` LAN detection), `API_URL_OVERRIDE_KEY`, `tokenStorage` integration, `HealthStatus` return type on `systemApi.health()`, and `usersApi.getById()`.
- **Incoming (`b8ae5bc`)**: Added `getCurrentApiBaseUrl()`, `getSwaggerDocsUrl()`, `registerUnauthorizedHandler()`, `usersApi.list()` filters (`role`, `search`, `is_active`), `usersApi.listTeachers()`, `usersApi.updateMe()`, and `systemApi.getInfo()`.
- **Resolution**: Merged all capabilities together—using `resolveDefaultApiBaseUrl()` as `DEFAULT_API_BASE_URL`, exposing both `API_BASE_URL` and `getCurrentApiBaseUrl()`/`getSwaggerDocsUrl()`, using `tokenStorage` + `API_URL_OVERRIDE_KEY`, keeping `registerUnauthorizedHandler` on `401`, and preserving every method on `systemApi`, `authApi`, `usersApi`, `studentsApi`, and `coursesApi`.

### 7. `src/types/index.ts` (Lines 13–21, 31–46, 137–157)
- **HEAD (`d4c9d0c`)**: Included `email?: string` in `UserUpdatePayload` and defined `HealthStatus`.
- **Incoming (`b8ae5bc`)**: Added `TeacherSummary`, `UserSelfUpdatePayload`, and `SystemInfo`.
- **Resolution**: Preserved all types (`TeacherSummary`, `UserUpdatePayload` with `email?`, `UserSelfUpdatePayload`, `HealthStatus`, and `SystemInfo`).

---

## 3. Other Errors Discovered & Fixed During Audit

1. **Duplicate `password` Field in `backend/app/schemas/user.py` (Lines 51 & 54)**:
   - Git's auto-merge duplicated `password: str | None = Field(...)` inside `UserUpdate`. Removed the duplicate field declaration.
2. **Broken Assertion Order in `backend/tests/test_auth.py` (Line 166)**:
   - `test_role_based_user_management` auto-merged `HEAD`'s user update/deletion of `second_id` (changing it from `admin` to `student` and deleting it) before `b8ae5bc`'s `assert sys_res.json()["total_admins"] == 2`, causing `assert 1 == 2`. Updated the test to assert `/api/system/info` (`total_admins == 2`) before deleting `second_id`, and `total_admins == 1` after deleting `second_id`.
3. **Unauthenticated Tab API Calls Triggering False Session-Expired Banner**:
   - `src/app/(tabs)/index.tsx` and `src/app/(tabs)/courses.tsx` fired API requests in `useFocusEffect` even when `token` was `null` before `_layout.tsx` redirected to `/(auth)/welcome`. Added `if (!token) { setLoading(false); return; }` guards.
4. **Placeholder MySQL Password in `backend/.env`**:
   - `studentmanagementbackend/backend/.env` still had `DB_PASSWORD=your_mysql_password_here`, causing `alembic current` and `/health` database checks to fail with MySQL error `1045 (Access denied)`. Updated the local gitignored `backend/.env` with the working local MySQL password (without exposing it).

---

## 4. Files Modified

- `backend/app/crud/user.py`
- `backend/app/schemas/user.py`
- `backend/tests/test_auth.py`
- `backend/.env` (local gitignored config only)
- `src/app/(auth)/login.tsx`
- `src/app/(auth)/register.tsx`
- `src/app/(auth)/welcome.tsx`
- `src/app/(tabs)/courses.tsx`
- `src/app/(tabs)/index.tsx`
- `src/context/AuthContext.tsx`
- `src/services/api.ts`
- `src/types/index.ts`
- `MERGE_CONFLICT_RESOLUTION_REPORT.md` (created)

---

## 5. Validation Commands Executed & Results

| Command | Result | Details |
|---|---|---|
| Conflict marker scan across `115` files | **PASS** | `0` conflict markers remaining |
| `npx tsc --noEmit` | **PASS** | Exited with code `0` (`0` TypeScript errors) |
| `npx expo export --platform android --clear` | **PASS** | Bundled `1396` modules into Hermes bytecode (`0` errors) |
| `npx expo start -c` (launched briefly to verify startup) | **PASS** | Loaded `.env` (`EXPO_PUBLIC_API_URL`), started Metro bundler cleanly (used port `8085` because `8081` was already busy on host) |
| `NODE_OPTIONS=--use-system-ca npx expo install --check` | **FAIL (Exit 1)** | Reports 4 SDK 58 version mismatches (see Remaining Problems below); without `--use-system-ca`, fails on local TLS CA |
| `python -m compileall -q app config.py database.py main.py run.py` | **PASS** | Exited with code `0` |
| `python -m alembic current` | **PASS** | Connected to MySQL (`MySQLImpl`) at `0002_teacher_role (head)` |
| `python -m pytest -v` | **PASS** | `9 passed` in `18.75s` (1 `StarletteDeprecationWarning` for `httpx`) |
| Live FastAPI + MySQL check (`uvicorn app.main:app --host 0.0.0.0 --port 8000`) | **PASS** | `GET /health` returned `{'status': 'ok', 'service': 'studentmanagementbackend', 'database': 'connected'}`; `/api/docs` and `/api/openapi.json` returned `200` |

---

## 6. Remaining Problems That Need Attention

1. **Expo SDK 58 Dependency Mismatches (`npx expo install --check`)**:
   - `@react-native-async-storage/async-storage@3.1.1` (expected `2.2.0` for Expo Go SDK 58)
   - `@expo/ui@58.0.30` (expected `~58.1.0`)
   - `expo@58.1.0` (expected `~58.1.1`)
   - `expo-router@58.0.33` (expected `~58.0.34`)
   - **Action**: Run `$env:NODE_OPTIONS="--use-system-ca"; npx expo install --fix` before testing in Expo Go on an Android device.
2. **Physical Phone API URL in Root `.env`**:
   - `c:\Users\user\Desktop\studentmanagementbackend\.env` currently has `EXPO_PUBLIC_API_URL=http://127.0.0.1:8000/api`. While `resolveDefaultApiBaseUrl()` automatically extracts the Metro LAN host on physical Expo Go devices (`Constants.expoConfig?.hostUri`), setting your PC's Wi-Fi LAN IP directly (or updating it in the app's **Settings** screen) is recommended if Metro runs in tunnel mode or across subnets.
3. **Uncommitted Git Merge State**:
   - Because commits and pushes require your permission, the merge in `c:\Users\user\Desktop\studentmanagementbackend` has all conflicts resolved on disk, ready for you to run `git add .` and `git commit` when ready.
4. **Teacher Enrollment Lookup Limitation (from earlier audit)**:
   - `GET /api/students/` scopes results to students already enrolled in a teacher's courses, so a teacher cannot see unassigned students in `EnrollStudentModal` or `course/enroll.tsx` until a dedicated eligible-students lookup endpoint is added.
