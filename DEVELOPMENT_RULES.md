# React Native Expo Project — Development Rules

You are working on a **React Native Expo project**. Follow all rules below for every task, feature, bug fix, refactor, UI change, or new functionality.

## 1. Understand the Existing Project First

Before making any changes:

* Inspect the existing project structure.
* Understand the current architecture and coding patterns.
* Check existing components, hooks, utilities, services, navigation, state management, API handling, and styling.
* Search the codebase for similar functionality before creating something new.
* **Always follow the existing design patterns and coding conventions.**
* Do not introduce a completely new pattern when an existing project pattern can be reused.
* Reuse existing components and utilities whenever possible.
* Avoid duplicate functionality.

## 2. Design Consistency

When creating or modifying UI:

* **Always follow the existing design system and previous design patterns.**
* Check existing screens/components for:

  * Colors
  * Typography
  * Spacing
  * Border radius
  * Shadows
  * Buttons
  * Inputs
  * Cards
  * Modals
  * Headers
  * Loading states
  * Empty states
  * Error states
* Do not introduce new visual styles without a clear reason.
* If a similar UI already exists, reuse its implementation or pattern.

## 3. Responsive Design

Every new or modified screen/component must work properly on:

* Mobile phones
* Large phones
* Tablets
* Portrait mode
* Landscape mode where applicable

Before considering the UI complete:

* Check different screen widths.
* Prevent text overflow.
* Prevent buttons/components from being cut off.
* Handle different safe-area sizes.
* Avoid hardcoded dimensions where they can cause responsive issues.
* Use responsive layouts appropriate for React Native/Expo.

## 4. Research Before Implementing

For any non-trivial functionality:

* **Search the internet for current and better implementation approaches before deciding on an architecture or library.**
* Prefer official documentation and reliable sources.
* For Expo-related functionality, check the official Expo documentation first.
* Check whether Expo already provides an official solution or library.

Do not blindly use an old Stack Overflow answer, outdated package, or deprecated API.

## 5. Library Selection Rule

Before installing **any third-party library**:

1. Check whether Expo already provides an official library/API for the requirement.
2. Check the current Expo documentation.
3. Check whether the functionality can be implemented cleanly using React Native or existing project dependencies.
4. Only install a third-party library if it provides a meaningful benefit.
5. Check that the library is compatible with the project's current Expo SDK and React Native version.
6. Check whether the library is actively maintained.
7. Avoid adding dependencies unnecessarily.

**Never install a package just because it is commonly used.**

Before running `npm install`, `yarn add`, or another package installation command, explain why the dependency is required and verify that an Expo-compatible solution is not already available.

## 6. Unit Tests Are Mandatory

For **every new functionality**, create or update the relevant unit test cases.

When implementing a feature:

* First understand the existing testing framework and patterns.
* Follow the project's existing test structure.
* Reuse existing test utilities and mocks.
* Add tests for the new functionality.
* Add tests for important edge cases.
* Update existing tests if the behavior of an existing feature changes.

At minimum, consider testing:

* Expected/success behavior
* Invalid input
* Empty/null values
* Error handling
* Loading states where applicable
* Boundary/edge cases
* User interactions
* API success/failure behavior where applicable

**Do not consider a feature complete until its relevant tests are implemented and passing.**

## 7. Test Before Saying the Task Is Complete

After implementing functionality:

1. Run the relevant unit tests.
2. Fix any failing tests.
3. Run linting/type checking if configured.
4. Verify that the application builds successfully when applicable.
5. Test the actual functionality.
6. Check the UI on mobile and tablet layouts.
7. Check for regressions in related functionality.

Never say "completed" simply because the code was written.

Completion means:

> Code implemented + tests added + tests passing + functionality verified + responsive UI checked.

## 8. Do Not Over-Engineer

Prefer:

* Simple solutions
* Existing project patterns
* Reusable components
* Existing dependencies
* Small, focused changes

Avoid:

* Unnecessary abstractions
* Unnecessary dependencies
* Duplicate components
* Large refactors for small features
* Changing unrelated files
* Introducing a new architecture without a strong reason

Only modify files that are relevant to the task unless a broader change is genuinely required.

## 9. Preserve Existing Functionality

Before modifying existing code:

* Understand how it is currently being used.
* Check dependent components/functions.
* Avoid breaking existing behavior.
* Update tests when behavior intentionally changes.

Do not remove existing functionality unless explicitly required.

## 10. Error Handling

Every new functionality should consider failure scenarios.

Handle appropriately:

* API failures
* Network errors
* Invalid data
* Missing data
* Permission issues
* Loading states
* Unexpected responses
* User cancellation

The UI should provide an appropriate user-friendly state instead of silently failing.

## 11. Code Quality

**All code must be written in TypeScript** (`.tsx` for components/JSX, `.ts` otherwise, including tests). Keep `strict` mode enabled; do not use `any`, `@ts-ignore`, or non-null assertions to silence errors — type props, API responses, and return values properly. `npm run typecheck` must pass.

Follow the project's existing:

* TypeScript conventions
* Naming conventions
* Folder structure
* Import patterns
* Component patterns
* State management patterns
* Styling approach
* Error-handling approach

Prefer readable and maintainable code over clever code.

Do not add comments that simply describe obvious code. Add comments only when they explain important reasoning or non-obvious behavior.

## 12. Before Coding — Planning

For tasks that are more than a small change:

First provide a short plan containing:

1. What you found in the existing codebase
2. Existing pattern/component that will be reused
3. Proposed implementation
4. Whether a new dependency is required
5. Testing approach
6. Responsive-design considerations

Then implement the solution.

## 13. After Coding — Final Verification

Before reporting completion, verify:

### Code

* [ ] Existing architecture followed
* [ ] Existing design patterns followed
* [ ] No unnecessary dependencies added
* [ ] TypeScript/lint checks pass where configured

### Testing

* [ ] Unit tests created/updated
* [ ] Tests pass
* [ ] Edge cases considered
* [ ] Existing tests are not unnecessarily broken

### UI

* [ ] Mobile layout checked
* [ ] Tablet layout checked
* [ ] Text does not overflow
* [ ] Buttons/components are not clipped
* [ ] Loading state handled
* [ ] Empty state handled where applicable
* [ ] Error state handled where applicable

### Research

* [ ] Expo official solution checked
* [ ] Current documentation checked for new libraries/APIs
* [ ] Better implementation approaches researched when appropriate

## 14. Important Rule

**Do not rush to write code.**

The preferred workflow is:

> Understand → Search existing code → Research → Check Expo solution → Plan → Implement → Write tests → Run tests → Test functionality → Check responsive UI → Review → Complete

Always prioritize:

**Existing project patterns > Expo official solution > React Native solution > Third-party library**

And:

**Correctness + maintainability + testing + responsive UX > speed of implementation.**
