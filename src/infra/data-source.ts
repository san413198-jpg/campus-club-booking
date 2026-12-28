import { DataSource } from 'typeorm';
import { User } from '../entities/User';
import { Club } from '../entities/Club';
import { Activity } from '../entities/Activity';
import { Booking } from '../entities/Booking';
import { VenueRequest } from '../entities/VenueRequest';

export function createDataSource(database = ':memory:'): DataSource {
  return new DataSource({
    type: 'better-sqlite3',
    database,
    entities: [User, Club, Activity, Booking, VenueRequest],
    synchronize: true,
    dropSchema: false,
  });
}
