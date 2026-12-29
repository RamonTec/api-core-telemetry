export interface State {
  readonly id: number;
  readonly isoCode: string;
  readonly name: string;
}

export interface Municipality {
  readonly id: number;
  readonly stateId: number;
  readonly name: string;
}

export interface Parish {
  readonly id: number;
  readonly municipalityId: number;
  readonly name: string;
}

export interface ParishDetail {
  readonly parish: Parish;
  readonly municipality: Municipality;
  readonly state: State;
}
