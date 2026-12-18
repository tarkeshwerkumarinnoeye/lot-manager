export interface AppErrorResult {
  message: string;
  code?: string;
}

interface PostgresLikeError {
  code?: string;
  message?: string;
  status?: number;
}

const PG_ERROR_MESSAGES: Record<string, string> = {
  "42501": "You do not have permission to perform this action.",
  "23P01":
    "One or more selected vehicles are no longer available for these dates. Please refresh availability and try again.",
  "23505": "This record already exists. Please check for duplicates and try again.",
  "23503": "A related record could not be found or is no longer available.",
  "28000": "Your session has expired. Please sign in again.",
};

export function mapDatabaseError(error: unknown): AppErrorResult {
  if (!error || typeof error !== "object") {
    return { message: "Something went wrong. Please try again." };
  }

  const err = error as PostgresLikeError;
  if (err.code && err.code in PG_ERROR_MESSAGES) {
    return {
      code: err.code,
      message: PG_ERROR_MESSAGES[err.code] ?? "Something went wrong. Please try again.",
    };
  }

  // Handle safe application-raised Postgres exceptions (errcode P0001) without exposing raw SQL.
  if (err.code === "P0001" && err.message) {
    const raw = err.message.toLowerCase();
    if (raw.includes("active reservation") || raw.includes("active booking")) {
      return {
        code: err.code,
        message:
          "This vehicle has active reservations. Cancel or complete them before archiving.",
      };
    }
    if (raw.includes("already archived")) {
      return {
        code: err.code,
        message: "This vehicle is already archived.",
      };
    }
    if (raw.includes("active lot membership")) {
      return {
        code: err.code,
        message: "You must be an active member of this lot to perform this action.",
      };
    }
    if (raw.includes("invalid lot name")) {
      return {
        code: err.code,
        message: "Lot name must be between 2 and 120 characters.",
      };
    }
    if (raw.includes("lot not found")) {
      return {
        code: err.code,
        message: "No lot was found with that Lot ID. Please check the ID and try again.",
      };
    }
    if (raw.includes("membership is not pending")) {
      return {
        code: err.code,
        message: "This membership request has already been reviewed.",
      };
    }
    if (raw.includes("vehicle submission is not pending")) {
      return {
        code: err.code,
        message: "This vehicle submission has already been reviewed.",
      };
    }
    if (raw.includes("manager cannot remove themselves")) {
      return {
        code: err.code,
        message: "A lot manager cannot remove themselves from the lot.",
      };
    }
    if (raw.includes("only active owner memberships can be removed")) {
      return {
        code: err.code,
        message: "Only active owner memberships can be removed.",
      };
    }
    if (
      raw.includes("only removed or rejected owner memberships can be reinstated")
    ) {
      return {
        code: err.code,
        message:
          "Only removed or rejected owner memberships can be added back.",
      };
    }
    if (raw.includes("invalid date range")) {
      return {
        code: err.code,
        message: "End date must not precede start date.",
      };
    }
    if (raw.includes("select at least one vehicle")) {
      return {
        code: err.code,
        message: "Please select at least one vehicle.",
      };
    }
    if (raw.includes("every vehicle must be approved")) {
      return {
        code: err.code,
        message:
          "Every selected vehicle must be approved and active in this lot.",
      };
    }
    if (raw.includes("booking is already cancelled")) {
      return {
        code: err.code,
        message: "This booking has already been cancelled.",
      };
    }
    if (raw.includes("only your own vehicle")) {
      return {
        code: err.code,
        message: "You can only create this reservation for your own active vehicle.",
      };
    }
    if (raw.includes("archived")) {
      return {
        code: err.code,
        message: "Archived vehicles cannot be used for new bookings.",
      };
    }
    if (raw.includes("not found")) {
      return {
        code: err.code,
        message: "The requested record could not be found.",
      };
    }
  }

  return {
    code: err.code,
    message: "Unable to complete the request right now. Please try again.",
  };
}

export function mapAuthError(error: unknown): string {
  if (!error || typeof error !== "object") {
    return "Authentication failed. Please try again.";
  }

  const err = error as PostgresLikeError;
  const raw = (err.message ?? "").toLowerCase();

  if (raw.includes("invalid login credentials")) {
    return "Invalid email or password. Please check your credentials and try again.";
  }
  if (raw.includes("email not confirmed")) {
    return "Please verify your email address using the link sent to your inbox before signing in.";
  }
  if (raw.includes("user already registered") || raw.includes("already been registered")) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (raw.includes("password should be at least")) {
    return "Password is too short. Please use at least 8 characters.";
  }
  if (raw.includes("rate limit") || err.status === 429) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (raw.includes("same password") || raw.includes("different from the old password")) {
    return "Your new password must be different from your current password.";
  }
  if (raw.includes("auth session missing")) {
    return "Your reset link has expired or is invalid. Please request a new password reset email.";
  }

  return "Unable to complete authentication. Please try again.";
}
