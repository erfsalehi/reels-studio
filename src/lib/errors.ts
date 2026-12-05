/**
 * Typed errors thrown by src/lib. Only src/cli turns them into messages and exit codes:
 * UsageError -> 2, everything else -> 1.
 */
export class ReelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** Bad command line: unknown flag, missing argument, invalid slug. */
export class UsageError extends ReelError {}

/** A file is missing or does not match its schema. */
export class SpecError extends ReelError {}

/** Voice-over words and script cannot be reconciled, or beats cannot be timed. */
export class TimingError extends ReelError {}

/** An external program (ffmpeg, Blender, Remotion) failed or could not be found. */
export class ToolError extends ReelError {}

/** OpenRouter answered with an error, or could not be reached. */
export class ApiError extends ReelError {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}
