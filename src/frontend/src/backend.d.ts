import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface SpeedRecord {
    speed: number;
    timestamp: Time;
}
export type Time = bigint;
export interface backendInterface {
    addSpeedRecord(speed: number): Promise<void>;
    clearHistory(): Promise<void>;
    getAllRecords(): Promise<Array<SpeedRecord>>;
    getRecordsSortedBySpeed(): Promise<Array<SpeedRecord>>;
}
