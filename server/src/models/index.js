const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// 1. Roles
const Role = sequelize.define('Role', {
  name: { type: DataTypes.STRING, allowNull: false, unique: true },
  permissions: { type: DataTypes.JSON, allowNull: true } // JSON for simple RBAC
}, { timestamps: false });

// 2. Users
const User = sequelize.define('User', {
  name: { type: DataTypes.STRING, allowNull: false },
  username: { type: DataTypes.STRING, allowNull: false, unique: true },
  password_hash: { type: DataTypes.STRING, allowNull: false },
  role_id: { type: DataTypes.INTEGER, allowNull: true },
  must_change_password: { type: DataTypes.BOOLEAN, defaultValue: true },
  refresh_token: { type: DataTypes.TEXT, allowNull: true }
});

// 3. Shops (Departments)
const Shop = sequelize.define('Shop', {
  name: { type: DataTypes.STRING, allowNull: false, unique: true }
}, { timestamps: false });

// 4. Products (Coach Types)
const Product = sequelize.define('Product', {
  name: { type: DataTypes.STRING, allowNull: false, unique: true },
  description: { type: DataTypes.STRING }
}, { timestamps: false });

// 5. Production Entries
const ProductionEntry = sequelize.define('ProductionEntry', {
  date: { type: DataTypes.DATEONLY, allowNull: false },
  target_qty: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  achieved_qty: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  rejected_qty: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 }
}, {
  indexes: [
    { fields: ['date'] },
    { fields: ['shop_id'] }
  ]
});

// 6. Machines
const Machine = sequelize.define('Machine', {
  name: { type: DataTypes.STRING, allowNull: false },
  status: { type: DataTypes.ENUM('Active', 'Under Maintenance', 'Broken'), defaultValue: 'Active' }
}, { timestamps: false });

// 7. Machine Logs
const MachineLog = sequelize.define('MachineLog', {
  date: { type: DataTypes.DATEONLY, allowNull: false },
  available_hours: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 24 },
  operating_hours: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
  maintenance_hours: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
  breakdown_hours: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
  root_cause: { type: DataTypes.STRING, allowNull: true }
}, {
  indexes: [
    { fields: ['date'] },
    { fields: ['machine_id'] }
  ]
});

// 8. Materials
const Material = sequelize.define('Material', {
  name: { type: DataTypes.STRING, allowNull: false, unique: true },
  unit: { type: DataTypes.STRING, allowNull: false },
  minimum_level: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 }
}, { timestamps: false });

// 9. Material Stock
const MaterialStock = sequelize.define('MaterialStock', {
  date: { type: DataTypes.DATEONLY, allowNull: false },
  opening_stock: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
  consumed: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
  current_stock: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 }
});

// 10. Employees
const Employee = sequelize.define('Employee', {
  name: { type: DataTypes.STRING, allowNull: false },
  designation: { type: DataTypes.STRING, allowNull: false }
}, { timestamps: false });

// 10b. Employee Attendance
const EmployeeAttendance = sequelize.define('EmployeeAttendance', {
  date: { type: DataTypes.DATEONLY, allowNull: false },
  status: { type: DataTypes.ENUM('Present', 'Absent', 'On Leave', 'Half-Day'), allowNull: false },
  overtime_hours: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 }
}, { timestamps: false });

// 11. Workforce Logs
const WorkforceLog = sequelize.define('WorkforceLog', {
  date: { type: DataTypes.DATEONLY, allowNull: false },
  shift: { type: DataTypes.ENUM('Morning', 'Evening', 'Night'), allowNull: false },
  total_count: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  present: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  absent: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  on_leave: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  overtime_hours: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 }
});

// 12. Delays
const Delay = sequelize.define('Delay', {
  date: { type: DataTypes.DATEONLY, allowNull: false },
  delay_type: { type: DataTypes.ENUM('Material Shortage', 'Machine Failure', 'Manpower', 'Power Cut', 'Other'), allowNull: false },
  duration_hours: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
  notes: { type: DataTypes.STRING, allowNull: true }
});

// Associations
Role.hasMany(User, { foreignKey: 'role_id' });
User.belongsTo(Role, { foreignKey: 'role_id' });

Shop.hasMany(ProductionEntry, { foreignKey: 'shop_id' });
ProductionEntry.belongsTo(Shop, { foreignKey: 'shop_id' });

Product.hasMany(ProductionEntry, { foreignKey: 'product_id' });
ProductionEntry.belongsTo(Product, { foreignKey: 'product_id' });

User.hasMany(ProductionEntry, { foreignKey: 'entered_by' });
ProductionEntry.belongsTo(User, { foreignKey: 'entered_by' });

Shop.hasMany(Machine, { foreignKey: 'shop_id' });
Machine.belongsTo(Shop, { foreignKey: 'shop_id' });

Machine.hasMany(MachineLog, { foreignKey: 'machine_id' });
MachineLog.belongsTo(Machine, { foreignKey: 'machine_id' });

Material.hasMany(MaterialStock, { foreignKey: 'material_id' });
MaterialStock.belongsTo(Material, { foreignKey: 'material_id' });

Shop.hasMany(Employee, { foreignKey: 'shop_id' });
Employee.belongsTo(Shop, { foreignKey: 'shop_id' });

Employee.hasMany(EmployeeAttendance, { foreignKey: 'employee_id' });
EmployeeAttendance.belongsTo(Employee, { foreignKey: 'employee_id' });

Shop.hasMany(EmployeeAttendance, { foreignKey: 'shop_id' });
EmployeeAttendance.belongsTo(Shop, { foreignKey: 'shop_id' });

Shop.hasMany(WorkforceLog, { foreignKey: 'shop_id' });
WorkforceLog.belongsTo(Shop, { foreignKey: 'shop_id' });

Shop.hasMany(Delay, { foreignKey: 'shop_id' });
Delay.belongsTo(Shop, { foreignKey: 'shop_id' });

module.exports = {
  sequelize,
  Role,
  User,
  Shop,
  Product,
  ProductionEntry,
  Machine,
  MachineLog,
  Material,
  MaterialStock,
  Employee,
  EmployeeAttendance,
  WorkforceLog,
  Delay
};
