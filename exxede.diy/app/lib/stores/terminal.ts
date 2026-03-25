import { atom, type WritableAtom } from 'nanostores';
import type { WebContainer } from '@webcontainer/api';
import type { ITerminal } from '~/types/terminal';

export class TerminalStore {
  showTerminal: WritableAtom<boolean> = atom(false);
  private terminal?: ITerminal;
  private boltTerminalInstance?: ITerminal;
  private webcontainer: Promise<WebContainer>;

  constructor(webcontainer: Promise<WebContainer>) {
    this.webcontainer = webcontainer;
  }

  toggleTerminal(value?: boolean) {
    if (value !== undefined) {
      this.showTerminal.set(value);
    } else {
      this.showTerminal.set(!this.showTerminal.get());
    }
  }

  attachTerminal(terminal: ITerminal) {
    this.terminal = terminal;
  }

  attachBoltTerminal(terminal: ITerminal) {
    this.boltTerminalInstance = terminal;
  }

  get boltTerminal() {
    return this.boltTerminalInstance;
  }

  onTerminalResize(cols: number, rows: number) {
    // Handle terminal resize
    if (this.terminal) {
      // Terminal resize logic would go here
      console.log('Terminal resized:', { cols, rows });
    }
  }
}