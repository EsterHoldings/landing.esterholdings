<template>
  <section class="faq-v2">
    <UiContainer>
      <div class="layout">
        <div class="left">
          <h2>{{ t("landing.sections.faqs__title") }}</h2>
          <TheFaqAccordion :items="displayedFaqData" />
          <p
            v-if="showHelpLink"
            class="help">
            {{ t("landing.sections.helpSection") }}
            <NuxtLink :to="localePath('/help')">
              {{ t("landing.sections.helpLinkText") }}
            </NuxtLink>
          </p>
        </div>

        <form
          v-if="publicSupportEnabled && !supportPaused"
          class="form"
          @submit.prevent="handleSubmit">
          <div class="form__header">
            <h3>{{ t("landing.sections.faqs__form_title") }}</h3>
            <p>{{ t("landing.sections.faqs__form_subtitle") }}</p>
          </div>

          <input
            v-model="formData.name"
            class="form__input"
            type="text"
            :placeholder="t('landing.sections.faqs__form_placeholders.name')"
            autocomplete="name"
            maxlength="120"
            required />

          <input
            ref="emailInput"
            v-model="formData.email"
            class="form__input"
            type="email"
            :placeholder="t('landing.sections.faqs__form_placeholders.email')"
            autocomplete="email"
            maxlength="255"
            :disabled="isRequestingCode || formState.isSubmitting"
            required />

          <div class="form__email-verification">
            <button
              class="form__verify-button"
              type="button"
              :disabled="isRequestingCode || formState.isSubmitting || resendSeconds > 0"
              @click="requestEmailCode">
              {{ t(`landing.sections.faqs__status.${codeButtonLabel}`, { seconds: resendSeconds }) }}
            </button>

            <p
              v-if="emailCodeStatus"
              class="form__status"
              :class="emailCodeStatus === 'code_sent' ? 'form__status--success' : 'form__status--error'"
              role="status">
              {{ t(`landing.sections.faqs__status.${emailCodeStatus}`) }}
              <a
                v-if="emailCodeStatus === 'unavailable' || emailCodeStatus === 'code_send_failed'"
                class="form__text-button"
                :href="cabinetLink('/auth/login')">
                {{ t("landing.sections.faqs__status.client_cabinet") }}
              </a>
            </p>

            <input
              v-if="emailCodeExpiresAt"
              ref="emailCodeInput"
              v-model.trim="emailCode"
              class="form__input"
              type="text"
              inputmode="numeric"
              autocomplete="one-time-code"
              pattern="[0-9]{8}"
              maxlength="8"
              :placeholder="t('landing.sections.faqs__status.code_placeholder')"
              :aria-label="t('landing.sections.faqs__status.code_placeholder')"
              required />
          </div>

          <input
            v-model="formData.website"
            name="website"
            type="text"
            tabindex="-1"
            autocomplete="off"
            hidden />

          <textarea
            v-model="formData.description"
            class="form__textarea"
            :placeholder="t('landing.sections.faqs__form_placeholders.description')"
            maxlength="10000"
            required />

          <div
            class="form__dropzone"
            :class="{ 'form__dropzone--hover': isDragging }"
            role="button"
            tabindex="0"
            :aria-label="t('landing.sections.faqs__dropzone_aria')"
            @click="triggerFileInput"
            @keydown.enter.space.prevent="triggerFileInput"
            @dragover.prevent="isDragging = true"
            @dragleave.prevent="isDragging = false"
            @drop.prevent="onDrop">
            <span>
              {{ t("landing.sections.faqs__dropzone_text") }}
              {{ t("landing.sections.faqs__status.attachment_limits") }}
            </span>
            <input
              ref="fileInputRef"
              type="file"
              class="form__file-input"
              multiple
              :accept="attachmentTypes.join(',')"
              @change="onFileSelect" />
          </div>

          <div
            v-if="selectedFilesLabel"
            class="form__files">
            {{ selectedFilesLabel }}
            <button
              class="form__text-button"
              type="button"
              @click="clearFiles">
              {{ t("landing.sections.faqs__status.remove_attachments") }}
            </button>
          </div>

          <p
            v-if="attachmentError"
            class="form__status form__status--error"
            role="alert">
            {{ t(`landing.sections.faqs__status.${attachmentError}`) }}
          </p>

          <div v-if="turnstileSiteKey">
            <div ref="verificationElement"></div>
            <p
              v-if="verificationFailed"
              class="form__status form__status--error"
              role="alert">
              {{ t("landing.sections.faqs__status.verification_failed") }}
              <button
                class="form__text-button"
                type="button"
                @click="resetVerification">
                {{ t("landing.sections.faqs__status.retry_verification") }}
              </button>
            </p>
          </div>

          <p
            v-if="formState.status"
            class="form__status"
            :class="formState.status === 'sent' ? 'form__status--success' : 'form__status--error'"
            role="status">
            {{ t(`landing.sections.faqs__status.${formState.status}`) }}
            <a
              v-if="formState.status === 'unavailable' || formState.status === 'failed'"
              class="form__text-button"
              :href="cabinetLink('/auth/login')">
              {{ t("landing.sections.faqs__status.client_cabinet") }}
            </a>
          </p>

          <button
            class="form__btn"
            type="submit"
            :disabled="formState.isSubmitting || isRequestingCode || !!attachmentError">
            {{
              t(formState.isSubmitting ? "landing.sections.faqs__status.sending" : "landing.sections.faqs__form_button")
            }}
          </button>
        </form>
        <aside
          v-else
          class="form">
          <div class="form__header">
            <h3>{{ t("landing.sections.faqs__form_title") }}</h3>
            <p>{{ t("landing.sections.faqs__status.cabinet_support") }}</p>
          </div>
          <a
            class="form__btn"
            :href="cabinetLink('/auth/login')">
            {{ t("landing.sections.faqs__status.client_cabinet") }}
          </a>
        </aside>
      </div>
    </UiContainer>
  </section>
</template>

<script setup lang="ts">
  import { withHumanCheck } from "~/utils/withHumanCheck";
  import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
  import { useRuntimeConfig } from "nuxt/app";
  import { useI18n } from "vue-i18n";
  import { useLocalePath } from "~/.nuxt/imports";
  import UiContainer from "~/components/ui/UiContainer.vue";
  import TheFaqAccordion from "~/components/block/TheFaqAccordion.vue";
  import { useCabinetLink } from "~/composables/useCabinetLink";
  import { useSupportTurnstile } from "~/composables/useSupportTurnstile";

  type FaqAccordionItem = {
    title: string;
    description: string;
    isActive: boolean;
  };

  type PublicFaqItem = {
    question?: string;
    answer?: string;
  };

  type EmailCodeTiming = { expires_in: number; resend_after: number };

  type SupportRequestError = {
    statusCode?: number;
    data?: { code?: string; errors?: Record<string, unknown> };
  };

  const props = withDefaults(
    defineProps<{
      limit?: number;
      showHelpLink?: boolean;
    }>(),
    {
      limit: 5,
      showHelpLink: true,
    }
  );

  const { t, tm, locale } = useI18n();
  const config = useRuntimeConfig();
  const localePath = useLocalePath();
  const { cabinetLink } = useCabinetLink();
  const turnstileSiteKey = String(config.public.supportTurnstileSiteKey || "").trim();
  const publicSupportEnabled = String(config.public.landingSupportEnabled) === "true";
  const supportPaused = ref(false);
  const {
    element: verificationElement,
    token: verificationToken,
    failed: verificationFailed,
    reset: resetVerification,
  } = useSupportTurnstile(turnstileSiteKey);

  const faqData = ref<FaqAccordionItem[]>([]);
  const apiFaqData = ref<FaqAccordionItem[]>([]);
  const attachmentTypes = ["image/png", "image/jpeg", "application/pdf"];
  const maxFileCount = 5;
  const maxAttachmentBytes = 20 * 1024 * 1024;

  const formData = ref({ name: "", email: "", description: "", website: "", files: [] as File[] });
  const formState = ref({
    isSubmitting: false,
    status: "",
  });
  const isDragging = ref(false);
  const fileInputRef = ref<HTMLInputElement | null>(null);
  const emailInput = ref<HTMLInputElement | null>(null);
  const emailCodeInput = ref<HTMLInputElement | null>(null);
  const isRequestingCode = ref(false);
  const emailCode = ref("");
  const emailCodeStatus = ref("");
  const emailCodeExpiresAt = ref(0);
  const emailCodeResendAt = ref(0);
  const clockTime = ref(0);
  let clockInterval: ReturnType<typeof setInterval> | undefined;

  const resendSeconds = computed(() => Math.max(0, Math.ceil((emailCodeResendAt.value - clockTime.value) / 1000)));
  const codeButtonLabel = computed(() => {
    if (isRequestingCode.value) return "sending_code";
    if (resendSeconds.value > 0) return "resend_after";
    return emailCodeExpiresAt.value ? "resend_code" : "send_code";
  });
  const supportHeaders = computed(() => ({
    Accept: "application/json",
    "X-Locale": locale.value,
    "Accept-Language": locale.value,
  }));

  const showHelpLink = computed(() => props.showHelpLink);
  const allFaqData = computed(() => (apiFaqData.value.length > 0 ? apiFaqData.value : faqData.value));
  const displayedFaqData = computed(() => {
    const items = allFaqData.value;
    return props.limit && props.limit > 0 ? items.slice(0, props.limit) : items;
  });
  const selectedFilesLabel = computed(() => {
    const files = formData.value.files;
    if (files.length === 0) return "";
    if (files.length === 1) return files[0]?.name;

    return t("landing.sections.faqs__status.files_selected", { count: files.length });
  });
  const attachmentError = computed(() => {
    const files = formData.value.files;
    if (
      files.length > maxFileCount ||
      files.reduce((total, file) => total + file.size, 0) > maxAttachmentBytes ||
      files.some(file => file.type && !attachmentTypes.includes(file.type))
    ) {
      return "attachments_invalid";
    }

    return "";
  });

  const apiUrl = (path: string) => {
    const base = String(config.public.apiBase || "https://server.esterholdings.com/api").replace(/\/+$/, "");
    return `${base}/${path.replace(/^\/+/, "")}`;
  };

  const buildFallbackFaqData = (): FaqAccordionItem[] => {
    const raw = tm("landing.sections.faqs__items") as any[];
    if (!Array.isArray(raw)) return [];

    const activeIndex = raw.length > 1 ? 1 : 0;
    return raw.map((_, index) => ({
      title: t(`landing.sections.faqs__items[${index}].title`),
      description: t(`landing.sections.faqs__items[${index}].description`),
      isActive: index === activeIndex,
    }));
  };

  const normalizePublicFaqItems = (items: PublicFaqItem[]): FaqAccordionItem[] => {
    const activeIndex = items.length > 1 ? 1 : 0;

    return items
      .map((item, index) => ({
        title: String(item?.question ?? "").trim(),
        description: String(item?.answer ?? "").trim(),
        isActive: index === activeIndex,
      }))
      .filter(item => item.title !== "" && item.description !== "");
  };

  const loadFaqData = async () => {
    faqData.value = buildFallbackFaqData();

    try {
      const response = await $fetch<{ data?: PublicFaqItem[] } | PublicFaqItem[]>(apiUrl("/public/faqs"), {
        query: {
          locale: locale.value,
          limit: props.limit && props.limit > 0 ? props.limit : undefined,
        },
        headers: supportHeaders.value,
      });

      const responseItems = Array.isArray(response) ? response : response?.data;
      const serverItems = Array.isArray(responseItems) ? normalizePublicFaqItems(responseItems) : [];
      apiFaqData.value = serverItems;
    } catch {
      apiFaqData.value = [];
    }
  };

  const triggerFileInput = () => fileInputRef.value?.click();

  const onFileSelect = (e: Event) => {
    const files = Array.from((e.target as HTMLInputElement).files ?? []);
    formData.value.files = files;
  };

  const onDrop = (e: DragEvent) => {
    isDragging.value = false;
    formData.value.files = Array.from(e.dataTransfer?.files ?? []);
    if (fileInputRef.value) fileInputRef.value.value = "";
  };

  const clearFiles = () => {
    formData.value.files = [];
    if (fileInputRef.value) fileInputRef.value.value = "";
  };

  const stopCooldownClock = () => {
    if (clockInterval !== undefined) clearInterval(clockInterval);
    clockInterval = undefined;
  };

  const clearEmailCode = () => {
    stopCooldownClock();
    emailCode.value = "";
    emailCodeStatus.value = "";
    emailCodeExpiresAt.value = 0;
    emailCodeResendAt.value = 0;
  };

  const handleSupportPause = (failure: SupportRequestError) => {
    if (failure.statusCode === 503 && failure.data?.code === "public_support_temporarily_unavailable") {
      supportPaused.value = true;
      stopCooldownClock();
    }
  };

  const requestEmailCode = async () => {
    if (isRequestingCode.value || formState.value.isSubmitting || resendSeconds.value > 0) return;
    if (!emailInput.value?.reportValidity()) return;

    const email = formData.value.email.trim();
    isRequestingCode.value = true;
    emailCodeStatus.value = "";
    formState.value.status = "";

    try {
      const response = await withHumanCheck(token =>
        $fetch<EmailCodeTiming | { data: EmailCodeTiming }>(apiUrl("/public/support/email-verification"), {
          method: "POST",
          retry: false,
          headers: supportHeaders.value,
          body: { email, locale: locale.value, website: formData.value.website, human_check: token },
        })
      );
      const timing = "data" in response ? response.data : response;
      if (!Number.isFinite(timing.expires_in) || timing.expires_in <= 0 || !Number.isFinite(timing.resend_after)) {
        emailCodeStatus.value = "code_send_failed";
        return;
      }

      clearEmailCode();
      clockTime.value = Date.now();
      emailCodeExpiresAt.value = clockTime.value + timing.expires_in * 1000;
      emailCodeResendAt.value = clockTime.value + timing.resend_after * 1000;
      emailCodeStatus.value = "code_sent";

      clockInterval = setInterval(() => {
        clockTime.value = Date.now();
        if (!resendSeconds.value) stopCooldownClock();
      }, 1000);

      await nextTick();
      emailCodeInput.value?.focus();
    } catch (error) {
      const failure = error as SupportRequestError;
      handleSupportPause(failure);
      const statuses: Record<number, string> = { 422: "invalid_email", 429: "rate_limited", 503: "unavailable" };
      emailCodeStatus.value = statuses[failure.statusCode ?? 0] ?? "code_send_failed";
    } finally {
      isRequestingCode.value = false;
    }
  };

  const handleSubmit = async () => {
    if (
      formState.value.isSubmitting ||
      isRequestingCode.value ||
      !publicSupportEnabled ||
      supportPaused.value ||
      attachmentError.value
    ) {
      return;
    }

    const name = formData.value.name.trim();
    const email = formData.value.email.trim();
    const message = formData.value.description.trim();
    if (!name || !email || !message) {
      formState.value.status = "incomplete";
      return;
    }

    if (!emailCodeExpiresAt.value) {
      formState.value.status = "email_code_required";
      return;
    }

    if (Date.now() >= emailCodeExpiresAt.value || !/^[0-9]{8}$/.test(emailCode.value)) {
      formState.value.status = "invalid_email_code";
      return;
    }

    if (turnstileSiteKey && !verificationToken.value) {
      formState.value.status = "verification_required";
      return;
    }

    formState.value = { isSubmitting: true, status: "" };

    const payload = new FormData();
    payload.append("name", name);
    payload.append("email", email);
    payload.append("email_code", emailCode.value);
    payload.append("message", message);
    payload.append("locale", locale.value);
    payload.append("website", formData.value.website);
    const pageUrl = window.location.origin + window.location.pathname;
    if (pageUrl.length <= 2048) payload.append("page_url", pageUrl);
    if (turnstileSiteKey) payload.append("turnstile_token", verificationToken.value);
    formData.value.files.forEach(file => payload.append("files[]", file));

    try {
      await withHumanCheck(token => {
        if (token) payload.set("human_check", token);
        return $fetch(apiUrl("/public/support/tickets"), {
          method: "POST",
          body: payload,
          retry: false,
          headers: supportHeaders.value,
        });
      });

      formData.value = { name: "", email: "", description: "", website: "", files: [] };
      clearFiles();
      formState.value.status = "sent";
    } catch (error) {
      const failure = error as SupportRequestError;
      handleSupportPause(failure);
      const errors = failure.data?.errors;
      const statuses: Record<number, string> = {
        413: "attachments_invalid",
        422: errors?.email_code ? "invalid_email_code" : errors?.turnstile_token ? "verification_required" : "invalid",
        429: "rate_limited",
        503: "unavailable",
      };
      if (failure.statusCode === 422 && errors?.email) {
        clearEmailCode();
        emailCodeStatus.value = "invalid_email";
      } else {
        formState.value.status = statuses[failure.statusCode ?? 0] ?? "failed";
      }
    } finally {
      formState.value.isSubmitting = false;
      if (turnstileSiteKey && !supportPaused.value) void resetVerification();
    }
  };

  watch(locale, () => {
    loadFaqData();
  });

  watch(() => formData.value.email, clearEmailCode);
  onBeforeUnmount(stopCooldownClock);

  onMounted(() => {
    loadFaqData();
  });
</script>

<style lang="scss" scoped>
  .faq-v2 {
    margin-top: 160px;
    margin-bottom: 94px;

    h2 {
      margin: 0;
      color: var(--landing-text-primary);
      font-size: 42px;
      line-height: 1.302;
      font-weight: 500;
    }
  }

  .layout {
    display: grid;
    grid-template-columns: 1fr 555px;
    gap: 20px;
    align-items: start;
  }

  .left {
    padding-top: 0;
  }

  .help {
    margin: 30px 0 0;
    color: var(--landing-text-primary);
    font-size: 16px;
    line-height: 1.302;
    font-weight: 700;

    a {
      font-weight: 700;
      color: var(--landing-accent-secondary);
      text-decoration: underline;

      &:hover {
        opacity: 0.8;
      }
    }
  }

  /* Override TheFaqAccordion styles for Figma parity */
  :deep(.faq-item) {
    max-width: none !important;
  }

  :deep(.faq-title) {
    color: var(--landing-accent) !important;
    font-size: 22px !important;
    font-weight: 700 !important;
  }

  :deep(.faq-answer) {
    padding: 0 !important;
  }

  :deep(.faq-answer p) {
    padding: 0 0 30px !important;
    color: var(--landing-text-secondary) !important;
    font-size: 16px !important;
    font-weight: 400 !important;
  }

  :deep(.faq-divider) {
    background: var(--landing-line) !important;
    margin: 0 !important;
  }

  :deep(.faq-question) {
    padding: 30px 0 !important;
    gap: 12px;
  }

  /* ---- Form card ---- */
  .form {
    background: var(--landing-surface-glass);
    border-radius: 20px;
    padding: 40px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    min-height: 630px;

    box-shadow: var(--landing-shadow-glass);
    border: 1px solid var(--landing-border-strong);

    &__header {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    h3 {
      margin: 0;
      color: var(--landing-accent-secondary);
      font-size: 42px;
      line-height: 1.302;
      font-weight: 400;
    }

    p {
      margin: 0;
      color: var(--landing-text-muted);
      font-size: 18px;
      line-height: 1.302;
      font-weight: 700;
    }

    &__input {
      width: 100%;
      border: 1px solid var(--landing-border);
      border-radius: 12px;
      padding: 16px;
      font-size: 16px;
      color: var(--landing-text-strong);
      background: transparent;
      outline: none;
      transition: border-color 0.2s;

      &::placeholder {
        color: var(--landing-text-tertiary);
        font-weight: 400;
      }

      &:focus {
        border-color: var(--landing-accent);
      }

      &:hover:not(:focus) {
        border-color: var(--landing-text-secondary);
      }
    }

    &__textarea {
      flex: 1 0 0;
      width: 100%;
      min-height: 100px;
      border: 1px solid var(--landing-border);
      border-radius: 12px;
      padding: 16px;
      font-size: 16px;
      color: var(--landing-text-strong);
      background: transparent;
      outline: none;
      resize: none;
      transition: border-color 0.2s;
      font-family: inherit;

      &::placeholder {
        color: var(--landing-text-tertiary);
        font-weight: 400;
      }

      &:focus {
        border-color: var(--landing-accent);
      }

      &:hover:not(:focus) {
        border-color: var(--landing-text-secondary);
      }
    }

    &__dropzone {
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px dashed var(--landing-accent);
      border-radius: 12px;
      padding: 16px;
      cursor: pointer;
      transition:
        background 0.2s,
        border-color 0.2s;
      text-align: center;

      &:hover,
      &--hover {
        background: color-mix(in srgb, var(--landing-accent) 8%, transparent);
      }

      span {
        color: var(--landing-text-tertiary);
        font-size: 16px;
        line-height: 1.302;
        pointer-events: none;
      }
    }

    &__file-input {
      display: none;
    }

    &__files {
      color: var(--landing-text-secondary);
      font-size: 14px;
      line-height: 1.302;
    }

    &__email-verification {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 12px;
    }

    &__verify-button {
      padding: 10px 16px;
      border: 1px solid var(--landing-border);
      border-radius: 12px;
      color: var(--landing-text-strong);
      font-weight: 600;
      cursor: pointer;

      &:hover:not(:disabled) {
        border-color: var(--landing-accent);
      }

      &:disabled {
        cursor: not-allowed;
        opacity: 0.65;
      }
    }

    &__text-button {
      margin-inline-start: 0.25rem;
      color: inherit;
      text-decoration: underline;
      cursor: pointer;
    }

    &__status {
      margin: -4px 0 0;
      font-size: 14px;
      line-height: 1.4;
      font-weight: 600;

      &--success {
        color: var(--landing-accent);
      }

      &--error {
        color: var(--landing-accent-secondary);
      }
    }

    &__btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 170px;
      height: 53px;
      padding-inline: 12px;
      background: var(--landing-accent);
      color: var(--landing-on-accent);
      font-size: 16px;
      font-weight: 700;
      text-align: center;
      border: none;
      border-radius: 12px;
      cursor: pointer;
      transition:
        background 0.2s,
        opacity 0.2s;
      font-family: inherit;

      &:hover {
        background: var(--landing-accent-hover);
      }

      &:active {
        opacity: 0.85;
      }

      &:disabled {
        cursor: not-allowed;
        opacity: 0.65;
      }
    }
  }

  @media (max-width: 1200px) {
    .layout {
      grid-template-columns: 1fr 460px;
    }
  }

  @media (max-width: 991px) {
    .faq-v2 {
      margin-top: 56px;
      margin-bottom: 56px;

      h2 {
        font-size: 34px;
      }
    }

    .layout {
      grid-template-columns: 1fr;
    }

    .left {
      padding-top: 0;
    }

    .form {
      min-height: auto;
      padding: 24px;

      h3 {
        font-size: 34px;
      }

      &__btn {
        width: 100%;
      }
    }
  }

  @media (max-width: 480px) {
    .form {
      padding: 20px;
      gap: 14px;
    }
  }
</style>
