import { booleanAttribute, Directive, effect, ElementRef, inject, input } from '@angular/core';
import { BrnPopover, provideBrnPopoverConfig, provideBrnPopoverDefaultOptions } from '@spartan-ng/brain/popover';
import { BrnSelect } from '@spartan-ng/brain/select';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmSelect],hlm-select',
	exportAs: 'hlmSelect',
	providers: [
		provideBrnPopoverConfig({
			align: 'start',
			sideOffset: 6,
		}),
		provideBrnPopoverDefaultOptions({ role: null, closeOnOutsidePointerEvents: false }),
	],
	hostDirectives: [
		{
			directive: BrnSelect,
			inputs: ['disabled', 'value', 'isItemEqualToValue', 'itemToString'],
			outputs: ['valueChange'],
		},
		{
			directive: BrnPopover,
			inputs: ['align', 'sideOffset', 'state', 'offsetX', 'scrollStrategy'],
			outputs: ['stateChanged', 'closed'],
		},
	],
	host: { 'data-slot': 'select' },
})
export class HlmSelect {
	private readonly _host = inject(ElementRef<HTMLElement>).nativeElement;
	private readonly _popover = inject(BrnPopover);
	public readonly closeOnOutsidePointerEvents = input(true, { transform: booleanAttribute });

	constructor() {
		classes(() => 'block');

		effect((onCleanup) => {
			if (!this.closeOnOutsidePointerEvents() || this._popover.stateComputed() !== 'open') {
				return;
			}

			const root = this._host.getRootNode();
			if (!(root instanceof ShadowRoot || root instanceof Document)) {
				return;
			}

			const closeOnOutsideClick = (event: MouseEvent) => {
				const path = event.composedPath();
				const pane = root.getElementById(this._popover.id());
				if (!path.includes(this._host) && (!pane || !path.includes(pane))) {
					this._popover.close();
				}
			};
			const document = this._host.ownerDocument;
			document.addEventListener('click', closeOnOutsideClick, true);
			onCleanup(() => document.removeEventListener('click', closeOnOutsideClick, true));
		});
	}
}
