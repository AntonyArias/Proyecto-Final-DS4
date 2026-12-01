import { Component, input } from '@angular/core';

export type AppIconName =
  | 'add'
  | 'client'
  | 'document'
  | 'error'
  | 'forest'
  | 'home'
  | 'info'
  | 'leaf'
  | 'logs'
  | 'logout'
  | 'moon'
  | 'payment'
  | 'project'
  | 'quote'
  | 'refresh'
  | 'report'
  | 'request'
  | 'services'
  | 'success'
  | 'sun'
  | 'users'
  | 'visit'
  | 'warning';

@Component({
  selector: 'app-icon',
  standalone: true,
  template: `
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      @switch (name()) {
        @case ('add') { <path d="M12 5v14M5 12h14" /> }
        @case ('client') { <circle cx="12" cy="8" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /> }
        @case ('document') { <path d="M7 3h7l4 4v14H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" /><path d="M14 3v5h5M9 13h6M9 17h6" /> }
        @case ('error') { <circle cx="12" cy="12" r="9" /><path d="m9 9 6 6m0-6-6 6" /> }
        @case ('forest') {
          <path d="M9 3 5.5 8h2L4 13h3l-2 3h8l-2-3h3l-3.5-5h2L9 3ZM17 8l-3 4h2l-2.5 4h6L17 12h2l-2-4Z" />
          <path d="M9 16v5m8-5v5M3 21h18" />
        }
        @case ('home') { <path d="m3 11 9-7 9 7M5 10v10h14V10M9 20v-6h6v6" /> }
        @case ('info') { <circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-8h.01" /> }
        @case ('leaf') { <path d="M20 4C13 4 7 6 6 12c-.6 3.4 1.4 5.7 4.5 5.7C16 17.7 19 11 20 4Z" /><path d="M4 21c3-5 7-9 12-12M8 16l-.6-4m4-1 3 .6" /> }
        @case ('logs') { <rect x="5" y="5" width="14" height="17" rx="2" /><path d="M9 5V3h6v4H9V5ZM8.5 12h7M8.5 16h7" /> }
        @case ('logout') { <path d="m10 17 5-5-5-5m5 5H3" /><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" /> }
        @case ('moon') { <path d="M20.5 14A8.5 8.5 0 0 1 10 3.5 8.5 8.5 0 1 0 20.5 14Z" /> }
        @case ('payment') { <rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M7 15h4" /> }
        @case ('project') { <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" /><path d="m9 13 2 2 4-4" /> }
        @case ('quote') { <path d="M6 3h8l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" /><path d="M14 3v5h5M8 12h7M8 16h7" /> }
        @case ('refresh') { <path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.5 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" /> }
        @case ('report') { <path d="M4 20V4m0 16h16" /><rect x="7" y="12" width="3" height="5" rx=".5" /><rect x="12" y="8" width="3" height="9" rx=".5" /><rect x="17" y="5" width="3" height="12" rx=".5" /> }
        @case ('request') { <path d="M4 5h16v14H4zM4 12h4l2 3h4l2-3h4" /> }
        @case ('services') { <path d="M20 4C13 4 7 6 6 12c-.6 3.4 1.4 5.7 4.5 5.7C16 17.7 19 11 20 4Z" /><path d="M4 21c3-5 7-9 12-12" /> }
        @case ('success') { <circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /> }
        @case ('sun') { <circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /> }
        @case ('users') { <path d="M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM16 5.2a3 3 0 0 1 0 5.6M18 15h.5a3.5 3.5 0 0 1 3.5 3.5V20" /> }
        @case ('visit') { <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /> }
        @case ('warning') { <path d="M10.3 4.3 2.7 18a2 2 0 0 0 1.8 3h15a2 2 0 0 0 1.8-3L13.7 4.3a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4m0 3h.01" /> }
      }
    </svg>
  `,
  styles: [`
    :host {
      display: inline-flex;
      width: 1.3em;
      height: 1.3em;
      flex: 0 0 auto;
      align-items: center;
      justify-content: center;
      vertical-align: middle;
    }

    svg {
      display: block;
      width: 100%;
      height: 100%;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.8;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `]
})
export class AppIconComponent {
  readonly name = input.required<AppIconName>();
}
