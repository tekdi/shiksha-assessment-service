import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import axios from "axios";
import { AuthContext } from "@/common/interfaces/auth.interface";
import { Test } from "../../tests/entities/test.entity";
import { TestAttempt } from "../../tests/entities/test-attempt.entity";

/**
 * Assessment context types that may send the "email on submission".
 * For now only RCT surveys; add a context type here (and in the admin
 * SubmitEmailSettings list) to enable it for other assessments.
 */
export const SUBMIT_EMAIL_CONTEXT_TYPES: string[] = ["RCT_SURVEY"];

export interface SubmitEmailInput {
  test: Test;
  attempt: TestAttempt;
  authContext: AuthContext;
  /** False when the attempt was already submitted before this call. */
  isFirstSubmit: boolean;
  /** Observers submitting on a learner's behalf never trigger the email. */
  isObserver: boolean;
}

/**
 * Email sent to the learner after they submit an assessment, when the
 * assessment has it switched on. Keeps all user-service and
 * notification-service calls out of AttemptsService.
 */
@Injectable()
export class SubmitEmailHelper {
  private readonly logger = new Logger(SubmitEmailHelper.name);

  constructor(private readonly configService: ConfigService) {}

  /** Whether this submit should send the email. */
  shouldSend({ test, isFirstSubmit, isObserver }: SubmitEmailInput): boolean {
    return (
      isFirstSubmit &&
      !isObserver &&
      !!test.sendSubmitEmail &&
      !!test.submitEmailTemplateKey &&
      SUBMIT_EMAIL_CONTEXT_TYPES.includes(test.contextType ?? "")
    );
  }

  /**
   * Fire-and-forget: sends the email if it applies, never throws and never
   * delays the submit response. Failures are only logged.
   */
  notifyOnSubmit(input: SubmitEmailInput): void {
    if (!this.shouldSend(input)) return;
    const { test, attempt, authContext } = input;
    this.send(test, attempt, authContext).catch((error) => {
      this.logger.error(
        `Failed to send submission email for attempt ${attempt.attemptId}`,
        { attemptId: attempt.attemptId, testId: test.testId, error: error?.message },
      );
    });
  }

  /**
   * Sends the assessment's chosen notification template to the learner.
   * Learner name/email come from the user service (same call as AI feedback);
   * the email goes through the notification service's /notification/send.
   * Needs USER_SERVICE_URL and NOTIFICATION_SERVICE_URL; skipped (with a warning) if either is missing.
   */
  private async send(
    test: Test,
    attempt: TestAttempt,
    authContext: AuthContext,
  ): Promise<void> {
    const userServiceUrl = this.configService.get<string>("USER_SERVICE_URL", "");
    const notificationUrl = this.configService.get<string>("NOTIFICATION_SERVICE_URL", "");
    if (!userServiceUrl || !notificationUrl || !authContext.token) {
      this.logger.warn(
        `Submission email skipped for test ${test.testId}: USER_SERVICE_URL, NOTIFICATION_SERVICE_URL or token missing`,
      );
      return;
    }

    const userResponse = await axios.get(`${userServiceUrl}/read/${attempt.userId}`, {
      headers: {
        Authorization: authContext.token,
        tenantid: authContext.tenantId,
        organisationId: authContext.organisationId,
      },
      timeout: 5_000,
    });
    const userData = userResponse.data?.result?.userData ?? {};
    const email: string | undefined = userData.email;
    if (!email) {
      this.logger.warn(`Submission email skipped: no email for user ${attempt.userId}`);
      return;
    }

    const firstName = userData.firstName ?? "";
    const lastName = userData.lastName ?? "";
    const submittedAt = attempt.submittedAt ?? new Date();

    const notifyResponse = await axios.post(
      `${notificationUrl.replace(/\/$/, "")}/notification/send`,
      {
        isQueue: false,
        context: test.submitEmailTemplateContext || "USER",
        key: test.submitEmailTemplateKey,
        replacements: {
          "{username}": `${firstName} ${lastName}`.trim(),
          "{firstName}": firstName,
          "{lastName}": lastName,
          "{testTitle}": test.title,
          "{submittedDate}": submittedAt.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
          "{currentYear}": String(submittedAt.getFullYear()),
          // Templates often use {programName}; for this email it is the assessment title.
          // (The notification service rejects a send when a placeholder has no replacement.)
          "{programName}": test.title,
        },
        email: { receipients: [email] },
      },
      { headers: { "Content-Type": "application/json" }, timeout: 10_000 },
    );

    // The notification service answers 200 even when the email channel fails:
    // the real outcome is in result.email.data / result.email.errors.
    const emailResult = notifyResponse.data?.result?.email;
    const emailErrors: any[] = emailResult?.errors ?? [];
    const sentCount: number = emailResult?.data?.length ?? 0;
    if (emailErrors.length > 0 || sentCount <= 0) {
      this.logger.error(
        `Submission email NOT sent for attempt ${attempt.attemptId} (template ${test.submitEmailTemplateContext || "USER"}/${test.submitEmailTemplateKey})`,
        {
          userId: attempt.userId,
          errors: emailErrors.map((e) => ({ error: e?.error, code: e?.code })),
          result: emailErrors.length ? undefined : notifyResponse.data?.result,
        },
      );
      return;
    }

    this.logger.log(
      `Submission email sent for attempt ${attempt.attemptId} (template ${test.submitEmailTemplateKey})`,
    );
  }
}
