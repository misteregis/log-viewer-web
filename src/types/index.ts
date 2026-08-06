export interface LogFile {
  name: string;
  size: number;
  modifiedAt: string;
}

export interface LogContent extends LogFile {
  content: string;
}
