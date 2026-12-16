import { AfterViewInit, Component, OnDestroy, OnInit } from '@angular/core';
import { CanvasComponent } from '../../components/canvas/canvas.component';
import { BaseGameWindowComponent } from '../base-game.component';
import { Chess } from './models/chess.class';
import { ChessInputHelper } from './models/chess.input.helper';
import { ChessRenderer } from './models/chess.renderer';

@Component({
  selector: 'app-chess',
  standalone: true,
  imports: [CanvasComponent],
  template: `
    <div class="flex flex-row items-center space-x-6">
      <span>
        Turn: <b>{{ game.state.currentPlayer }}</b>
      </span>
      <label>
        <input
          type="checkbox"
          [checked]="game.isRotationEnabled"
          (change)="toggleRotation()" />
        Rotate board on Black's turn
      </label>
    </div>
    <app-canvas [displayMode]="'horizontal'" #gameCanvas></app-canvas>
    <b>FPS: {{ fps }}</b>
  `,
})
export class ChessGameWindowComponent
  extends BaseGameWindowComponent
  implements OnInit, AfterViewInit, OnDestroy
{
  public override game!: Chess;

  private _inputHelper = new ChessInputHelper();
  private _renderer = new ChessRenderer();

  public override ngOnInit(): void {
    super.ngOnInit();
    this.game = this.game as Chess;
  }

  public override ngAfterViewInit(): void {
    super.ngAfterViewInit();
    this.render();
  }

  public override ngOnDestroy(): void {
    super.ngOnDestroy();
  }

  public override restart(): void {
    this.game.reset();
    this._inputHelper.clearAllInput(this.game);
    this.render();
  }

  public toggleRotation(): void {
    this.game.isRotationEnabled = !this.game.isRotationEnabled;
  }

  protected override update(): void {
    super.update();
    if (!this.isPaused && this._inputHelper.handleInput(this.game)) {
      this.restart();
    }
    this.render();
  }

  private render(): void {
    const context = this._canvas?.getContext('2d');
    if (context) {
      this._renderer.render(context, this.game);
    }
  }
}
