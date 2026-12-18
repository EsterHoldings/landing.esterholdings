<template>
  <div class="header-v2">
    <Transition name="overlay-fade">
      <div
        v-if="isMobileMenuOpen"
        class="overlay"
        @click="closeMobileMenu"></div>
    </Transition>
    <div class="header-v2__fixed">
      <UiContainer class="!p-0">
        <header
          class="header-v2__bar"
          :class="{ 'header-v2__bar--menu-open': isMobileMenuOpen }">
          <NuxtLink
            :to="localePath('/')"
            class="logo">
            <span class="logo__theme logo__theme--light">
              <UiIconLogoLight />
            </span>
            <span class="logo__theme logo__theme--dark">
              <UiIconLogo />
            </span>
          </NuxtLink>

          <nav class="desktop-nav">
            <HeaderLink
              v-for="link in linksList"
              :key="link.key"
              :link-key="link.key"
              :name="link.name"
              :activeLink="activeLink"
              :isInvertColor="useDarkHeaderIcons"
              @click.stop="handleClick(link.key, $event)" />
          </nav>

          <div class="actions">
            <LanguageSwitcher />
            <button
              class="theme-btn"
              type="button"
              @click="themeStore.toggleTheme()">
              <UiIconMoon
                class="theme-btn__icon theme-btn__icon--light"
                :class="{ 'svg-invert': useDarkHeaderIcons }" />
              <UiIconSun
                class="theme-btn__icon theme-btn__icon--dark"
                :class="{ 'svg-invert': useDarkHeaderIcons }" />
            </button>
            <a
              :href="cabinetLink('/auth/login')"
              class="auth-link auth-link--login">
              {{ t("landing.header.auth.login") }}
            </a>
            <a
              :href="cabinetLink('/auth/registration')"
              class="auth-register-link">
              <UiButtonDefault
                state="primary"
                class="auth-register">
                {{ t("landing.header.auth.register") }}
              </UiButtonDefault>
            </a>
          </div>

          <button
            class="burger"
            :class="{ 'burger--open': isMobileMenuOpen }"
            type="button"
            @click="toggleMenu">
            <span></span>
            <span></span>
            <span></span>
          </button>
        </header>
      </UiContainer>
    </div>

    <Transition
      name="desktop-menu-fade"
      mode="out-in">
      <div
        v-if="!isMobileMenuOpen && activeLink"
        :key="activeLink"
        class="desktop-menu">
        <div
          ref="menuRef"
          class="desktop-menu__content"
          :style="menuContentStyle">
          <TradingMenu
            v-if="activeLink === 'Trading'"
            :activeLink="activeLink" />
          <CompanyMenu
            v-else-if="activeLink === 'Company'"
            :activeLink="activeLink" />
        </div>
      </div>
    </Transition>

    <Transition name="mobile-menu-fade">
      <div
        v-if="isMobileMenuOpen"
        class="mobile-menu">
        <div class="mobile-menu__panel">
          <div class="mobile-menu__items">
            <HeaderMobileLink
              v-for="link in linksList"
              :key="`${link.key}-${activeLink}`"
              :name="link.name"
              :linkKey="link.key"
              :headerItems="headerItems"
              :activeLink="activeLink"
              @click="handleClick(link.key)" />
          </div>
          <div class="mobile-menu__footer">
            <div class="mobile-menu__line mobile-menu__line--lang">
              <LanguageSwitcher />
              <span>{{ currentLocaleLabel }}</span>
            </div>
            <button
              class="theme-inline mobile-menu__line"
              type="button"
              @click="themeStore.toggleTheme()">
              <UiIconMoon v-if="themeStore.currentTheme === 'light'" />
              <UiIconSun v-else />
              <span>{{ themeStore.currentTheme === "light" ? "Night Mode" : "Day Mode" }}</span>
            </button>
            <a
              :href="cabinetLink('/auth/login')"
              class="auth-link auth-link--mobile mobile-menu__line">
              <UiIconLogout class="login-icon" />
              {{ t("landing.header.auth.login") }}
            </a>
            <a
              :href="cabinetLink('/auth/registration')"
              class="mobile-register">
              <UiButtonDefault
                state="primary"
                class="auth-register auth-register--mobile">
                {{ t("landing.header.auth.register") }}
              </UiButtonDefault>
            </a>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
  import { useI18n } from "vue-i18n";
  import { useLocalePath } from "#imports";
  import { ref, computed, onMounted, onBeforeUnmount, watch, provide } from "vue";
  import { useRoute } from "vue-router";
  import { useUiStore } from "~/stores/uiStore";
  import { useThemeStore } from "~/stores/themeStore.js";
  import useTrackScroll, { isSlideWithoutPicture } from "./LandingHeader/composables/trackScroll";
  import UiIconLogo from "~/components/ui/UiIconLogo.vue";
  import UiIconLogoLight from "~/components/ui/UiIconLogoLight.vue";
  import UiIconMoon from "~/components/ui/UiIconMoon.vue";
  import UiIconSun from "~/components/ui/UiIconSun.vue";
  import UiIconLogout from "~/components/ui/UiIconLogout.vue";
  import UiButtonDefault from "~/components/ui/UiButtonDefault.vue";
  import HeaderLink from "./LandingHeader/components/HeaderLink.vue";
  import HeaderMobileLink from "./LandingHeader/components/HeaderMobileLink.vue";
  import UiContainer from "~/components/ui/UiContainer.vue";
  import TradingMenu from "./LandingHeader/components/TradingMenu.vue";
  import CompanyMenu from "./LandingHeader/components/CompanyMenu.vue";
  import LanguageSwitcher from "./LandingHeader/components/LanguageSwitcher.vue";
  import { useCabinetLink } from "~/composables/useCabinetLink";

  const themeStore = useThemeStore();
  const uiStore = useUiStore();
  const route = useRoute();
  const { isBlurred } = useTrackScroll();
  const { t, locale } = useI18n();
  const localePath = useLocalePath();
  const { cabinetLink } = useCabinetLink();

  const activeLink = ref("");
  const headerItems = ref();
  const isMobileMenuOpen = ref(false);
  const menuRef = ref(null);
  const windowWidth = ref(0);
  const menuOffsetLeft = ref(0);

  const closeMobileMenu = () => {
    isMobileMenuOpen.value = false;

    const elements = [document.documentElement, document.body];
    elements.forEach(element => {
      element.classList.remove("scroll-unlocked", "overflow-hidden", "fixed", "landing-scroll-locked");
      element.style.overflow = "";
      element.style.overflowY = "";
      element.style.position = "";
      element.style.width = "";
      element.style.top = "";
      element.style.left = "";
      element.style.right = "";
    });
  };

  provide("stateLink", activeLink);
  provide("closeMobileMenu", closeMobileMenu);

  const linksList = computed(() => [
    { key: "Trading", name: t("landing.header.nav.trading") },
    { key: "Company", name: t("landing.header.nav.company") },
  ]);

  const currentLocaleLabel = computed(() => {
    const labels = {
      en: "English",
      uk: "Українська",
      de: "Deutsch",
      es: "Español",
      fr: "Français",
      it: "Italiano",
      pt: "Português",
      ru: "Русский",
      tr: "Türkçe",
      he: "עברית",
      hi: "हिन्दी",
      ja: "日本語",
      ko: "한국어",
      zh: "中文",
      pl: "Polski",
      ro: "Română",
    };
    return labels[locale.value] || "English";
  });

  const isThemeLight = computed(() => {
    if (themeStore.currentTheme === "dark") return false;

    return uiStore.headerScrolled || isMobileMenuOpen.value || isBlurred.value;
  });

  const isWithPicture = computed(() => {
    if (themeStore.currentTheme === "dark") return false;
    return isSlideWithoutPicture.value;
  });

  const forceSvgInvert = computed(() => {
    const baseRouteName = route.name?.toString().split("___")[0];
    return themeStore.currentTheme === "light" && baseRouteName !== "index";
  });

  const useDarkHeaderIcons = computed(() => isThemeLight.value || isWithPicture.value || forceSvgInvert.value);

  const updateWindowWidth = () => {
    if (process.client) windowWidth.value = window.innerWidth;
  };

  const menuContentStyle = computed(() => {
    if (activeLink.value === "Trading") return { left: "50%", transform: "translateX(-50%)" };
    return { left: `${menuOffsetLeft.value}px` };
  });

  const handleClick = (name, event) => {
    if (activeLink.value !== name) {
      activeLink.value = name;
      uiStore.showMenu = true;
      if (event?.currentTarget) {
        const rect = event.currentTarget.getBoundingClientRect();
        menuOffsetLeft.value = rect.left;
      }
    } else {
      activeLink.value = "";
      uiStore.showMenu = false;
    }
  };

  const handleClickOutside = event => {
    const menuEl = menuRef.value;
    if (!menuEl || !activeLink.value) return;
    if (!menuEl.contains(event.target)) {
      activeLink.value = "";
      uiStore.showMenu = false;
    }
  };

  const toggleMenu = () => {
    isMobileMenuOpen.value = !isMobileMenuOpen.value;
    uiStore.showMenu = false;
    activeLink.value = "";

    if (isMobileMenuOpen.value) {
      document.documentElement.classList.add("landing-scroll-locked");
      document.body.classList.add("landing-scroll-locked");
    } else {
      closeMobileMenu();
    }
  };

  onMounted(() => {
    updateWindowWidth();
    window.addEventListener("resize", updateWindowWidth);
    document.addEventListener("click", handleClickOutside);
    closeMobileMenu();
    activeLink.value = "";
    uiStore.showMenu = false;
  });

  onBeforeUnmount(() => {
    window.removeEventListener("resize", updateWindowWidth);
    document.removeEventListener("click", handleClickOutside);
    closeMobileMenu();
  });

  watch(
    () => route.fullPath,
    () => {
      activeLink.value = "";
      uiStore.showMenu = false;
      closeMobileMenu();
    }
  );

  watch(windowWidth, width => {
    if (width > 991 && isMobileMenuOpen.value) closeMobileMenu();
    if (width <= 991 && activeLink.value) {
      activeLink.value = "";
      uiStore.showMenu = false;
    }
  });
</script>

<style lang="scss" scoped>
  .header-v2 {
    &__fixed {
      position: fixed;
      inset: 0 0 auto 0;
      z-index: 10000;
      padding: 20px;
      transition:
        border-radius 0.2s ease,
        background-color 0.2s ease,
        border-color 0.2s ease,
        box-shadow 0.2s ease;
    }

    &__bar {
      box-shadow: var(--landing-shadow-glass);
      min-height: 79px;
      border-radius: 20px;
      background: var(--landing-surface-glass);
      border: 1px solid var(--landing-border-strong);
      backdrop-filter: blur(6px);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      padding: 20px;

      &--menu-open {
        border-bottom-left-radius: 0;
        border-bottom-right-radius: 0;
      }
    }
  }

  .logo {
    display: inline-flex;
    align-items: center;

    &__theme {
      display: inline-flex;
      align-items: center;
    }

    &__theme--dark {
      display: none;
    }

    :deep(svg:not(.logo-flat)) {
      width: 88px;
      height: 39px;
    }

    :deep(.logo-flat) {
      width: 90px;
      height: 40px;
    }
  }

  .desktop-nav {
    display: flex;
    align-items: center;
    gap: 60px;
    flex: 1;
    justify-content: center;

    :deep(.header__link) {
      gap: 4px;
      color: var(--landing-text-secondary);
    }

    :deep(.h5) {
      font-size: 16px;
      line-height: normal;
      font-weight: 700;
      color: var(--landing-text-secondary) !important;
    }

    :deep(svg) {
      width: 20px;
      height: 20px;
      color: var(--landing-text-secondary);
    }
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 30px;

    :deep(.language-wrapper .icon) {
      display: inline-flex;
      width: 18px;
      height: 18px;
      color: var(--landing-text-secondary);
      transition: color 0.2s ease;
    }

    :deep(.language-wrapper .icon svg) {
      width: 18px;
      height: 18px;
    }

    :deep(.language-wrapper .dropdown) {
      right: -8px;
      top: 32px;
    }
  }

  .theme-btn,
  .theme-inline {
    border: 0;
    background: transparent;
    color: var(--landing-text-primary);
    display: inline-flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    padding: 0;

    :deep(svg) {
      width: 18px;
      height: 18px;
      color: var(--landing-text-secondary);
    }
  }

  .theme-btn__icon--dark {
    display: none;
  }

  :global(:root[data-theme="dark"] .logo__theme--light) {
    display: none;
  }

  :global(:root[data-theme="dark"] .logo__theme--dark) {
    display: inline-flex;
  }

  :global(:root[data-theme="dark"] .theme-btn__icon--light) {
    display: none;
  }

  :global(:root[data-theme="dark"] .theme-btn__icon--dark) {
    display: inline-flex;
  }

  .auth-link {
    color: var(--landing-text-secondary);
    text-decoration: none;
    font-size: 16px;
    line-height: normal;
    font-weight: 700;
  }

  :deep(.auth-register.btn) {
    height: auto;
    min-width: unset;
    border-radius: 12px;
    padding: 10px 16px;
    font-size: 16px;
    font-weight: 700;
    line-height: normal;
    background: var(--landing-accent) !important;
    color: var(--landing-on-accent) !important;
  }

  :deep(.auth-register.btn:hover) {
    background: var(--landing-accent-hover) !important;
  }

  .burger {
    display: none;
    width: 20px;
    height: 20px;
    border: 0;
    background: transparent;
    flex-direction: column;
    justify-content: space-between;
    padding: 2px 0;
    cursor: pointer;

    span {
      display: block;
      width: 100%;
      height: 2px;
      background: var(--landing-text-primary);
      transition: transform 0.2s ease;
    }

    &--open {
      span:nth-child(1) {
        transform: translateY(7px) rotate(45deg);
      }
      span:nth-child(2) {
        opacity: 0;
      }
      span:nth-child(3) {
        transform: translateY(-7px) rotate(-45deg);
      }
    }
  }

  .desktop-menu {
    position: fixed;
    top: 96px;
    left: 0;
    right: 0;
    z-index: 9998;
    pointer-events: none;

    &__content {
      position: absolute;
      pointer-events: auto;
      margin-top: 20px;
      transform-origin: top center;

      :deep(.menu-wrapper) {
        transform: translateZ(0);
        transition:
          opacity 0.24s ease,
          background-color 0.24s ease,
          border-color 0.24s ease,
          box-shadow 0.24s ease,
          backdrop-filter 0.24s ease,
          -webkit-backdrop-filter 0.24s ease;
        will-change: opacity, backdrop-filter;
      }
    }
  }

  .overlay {
    position: fixed;
    inset: 0;
    z-index: 9997;
    background: var(--landing-overlay);
    backdrop-filter: blur(12px);
  }

  .mobile-menu {
    position: fixed;
    inset: 96px 20px 20px 20px;
    z-index: 9999;

    &__panel {
      height: 100%;
      border-radius: 0 0 20px 20px;
      background: var(--landing-surface-glass);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      border: 1px solid var(--landing-border-strong);
      box-shadow: var(--landing-shadow-glass);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
      transform: translateZ(0);
      transition:
        opacity 0.24s ease,
        background-color 0.24s ease,
        border-color 0.24s ease,
        box-shadow 0.24s ease,
        backdrop-filter 0.24s ease,
        -webkit-backdrop-filter 0.24s ease;
      will-change: opacity, backdrop-filter;
    }

    &__items {
      padding: 20px 20px 0;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
    }

    &__footer {
      padding: 16px 22px 20px;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 30px;
    }

    &__line {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      color: var(--landing-text-tertiary);
      text-decoration: none;
      font-size: 16px;
      line-height: normal;
      font-weight: 600;

      :deep(svg) {
        width: 18px;
        height: 18px;
      }
    }

    &__line--lang {
      :deep(.language-wrapper .dropdown) {
        right: 0;
        top: -180px;
      }
    }
  }

  .auth-link--mobile {
    color: var(--landing-text-tertiary);

    .login-icon {
      transform: rotate(180deg);
      flex-shrink: 0;
    }
  }

  .mobile-register :deep(button) {
    min-width: 160px;
    height: 56px;
    border-radius: 16px;
    font-size: 18px;
    font-weight: 700;
    line-height: 1;
    padding: 0 26px;
  }

  .mobile-register {
    align-self: flex-end;
  }

  .mobile-menu .theme-inline {
    color: var(--landing-text-tertiary);
    border: 0;
    background: transparent;
    padding: 0;
    cursor: pointer;
  }

  .svg-invert {
    filter: invert(1);
  }

  .dropdown-enter-active,
  .dropdown-leave-active {
    transition:
      opacity 0.25s ease,
      transform 0.25s ease;
  }

  .dropdown-enter-from,
  .dropdown-leave-to {
    opacity: 0;
    transform: translateY(-8px);
  }

  .desktop-menu-fade-enter-active,
  .desktop-menu-fade-leave-active {
    transition:
      opacity 0.24s ease,
      transform 0.24s ease;
  }

  .desktop-menu-fade-enter-from,
  .desktop-menu-fade-leave-to {
    opacity: 0;
    transform: translateY(-10px) scale(0.98);
  }

  .desktop-menu-fade-enter-from .desktop-menu__content :deep(.menu-wrapper),
  .desktop-menu-fade-leave-to .desktop-menu__content :deep(.menu-wrapper) {
    opacity: 0;
  }

  .mobile-menu-fade-enter-active,
  .mobile-menu-fade-leave-active {
    transition:
      opacity 0.24s ease,
      transform 0.24s ease;
  }

  .mobile-menu-fade-enter-from,
  .mobile-menu-fade-leave-to {
    opacity: 0;
    transform: translateY(-10px);
  }

  .mobile-menu-fade-enter-from .mobile-menu__panel,
  .mobile-menu-fade-leave-to .mobile-menu__panel {
    opacity: 0;
  }

  .overlay-fade-enter-active,
  .overlay-fade-leave-active {
    transition: opacity 0.24s ease;
  }

  .overlay-fade-enter-from,
  .overlay-fade-leave-to {
    opacity: 0;
  }

  @media (max-width: 991px) {
    .header-v2 {
      &__fixed {
        padding: 20px 20px 0;
      }
    }

    .desktop-nav,
    .desktop-menu,
    .actions {
      display: none;
    }

    .burger {
      display: inline-flex;
    }
  }
</style>
