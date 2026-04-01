import Time "mo:core/Time";
import Array "mo:core/Array";
import List "mo:core/List";
import Order "mo:core/Order";

actor {
  type SpeedRecord = {
    timestamp : Time.Time;
    speed : Float;
  };

  module SpeedRecord {
    public func compare(a : SpeedRecord, b : SpeedRecord) : Order.Order {
      Float.compare(b.speed, a.speed);
    };
  };

  let speedRecords = List.empty<SpeedRecord>();

  public shared ({ caller }) func addSpeedRecord(speed : Float) : async () {
    let record : SpeedRecord = {
      timestamp = Time.now();
      speed;
    };
    speedRecords.add(record);
  };

  public shared ({ caller }) func clearHistory() : async () {
    speedRecords.clear();
  };

  public query ({ caller }) func getAllRecords() : async [SpeedRecord] {
    speedRecords.toArray().sort();
  };

  public query ({ caller }) func getRecordsSortedBySpeed() : async [SpeedRecord] {
    speedRecords.toArray().sort();
  };
};
