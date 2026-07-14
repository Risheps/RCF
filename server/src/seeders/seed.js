const bcrypt = require('bcryptjs');
const {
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
} = require('../models');

async function seed() {
  await sequelize.sync({ force: true }); // Reset database
  
  console.log('Seeding Roles...');
  const roles = await Role.bulkCreate([
    { name: 'Administrator', permissions: { all: true } },
    { name: 'Production Engineer', permissions: { modules: ['production', 'dashboard'] } },
    { name: 'Shop Supervisor', permissions: { modules: ['workforce', 'machines', 'materials'] } },
    { name: 'Department Head', permissions: { modules: ['performance', 'delays'] } },
    { name: 'Management', permissions: { modules: ['reports', 'dashboard'] } },
  ]);

  console.log('Seeding Users...');
  const adminHash = await bcrypt.hash('admin123', 10);
  const engineerHash = await bcrypt.hash('engineer123', 10);
  const supervisorHash = await bcrypt.hash('supervisor123', 10);
  const headHash = await bcrypt.hash('head123', 10);
  const managementHash = await bcrypt.hash('management123', 10);
  
  const adminRole = roles.find(r => r.name === 'Administrator');
  const peRole = roles.find(r => r.name === 'Production Engineer');
  const supervisorRole = roles.find(r => r.name === 'Shop Supervisor');
  const headRole = roles.find(r => r.name === 'Department Head');
  const managementRole = roles.find(r => r.name === 'Management');
  
  const users = await User.bulkCreate([
    { name: 'Admin User', username: 'admin', password_hash: adminHash, role_id: adminRole.id, must_change_password: false },
    { name: 'Prod Engineer 1', username: 'engineer', password_hash: engineerHash, role_id: peRole.id, must_change_password: false },
    { name: 'Shop Supervisor 1', username: 'supervisor', password_hash: supervisorHash, role_id: supervisorRole.id, must_change_password: false },
    { name: 'Department Head 1', username: 'head', password_hash: headHash, role_id: headRole.id, must_change_password: false },
    { name: 'Management User', username: 'management', password_hash: managementHash, role_id: managementRole.id, must_change_password: false },
  ]);

  console.log('Seeding Shops...');
  const shops = await Shop.bulkCreate([
    { name: 'Mechanical' },
    { name: 'Electrical' },
    { name: 'Paint Shop' },
    { name: 'Bogie Shop' },
    { name: 'Wheel Shop' },
    { name: 'Furnishing Shop' }
  ]);

  console.log('Seeding Products...');
  const products = await Product.bulkCreate([
    { name: 'LHB AC 3-Tier', description: 'Linke Hofmann Busch AC 3-Tier Coach' },
    { name: 'LHB AC 2-Tier', description: 'Linke Hofmann Busch AC 2-Tier Coach' },
    { name: 'Vande Bharat', description: 'Train 18 Semi-High Speed' },
    { name: 'ICF Sleeper', description: 'Conventional Sleeper Coach' }
  ]);

  console.log('Seeding Machines...');
  const machines = [];
  for(let i=0; i<15; i++) {
    machines.push({
      name: `Machine ${String.fromCharCode(65+i)}-${1000+i}`,
      shop_id: shops[i % shops.length].id,
      status: i % 5 === 0 ? 'Under Maintenance' : 'Active'
    });
  }
  const createdMachines = await Machine.bulkCreate(machines);

  console.log('Seeding Materials...');
  const materials = [];
  for(let i=1; i<=20; i++) {
    materials.push({
      name: `Material ${i} (Paint, Steel, Wire, etc)`,
      unit: i % 2 === 0 ? 'Kg' : 'Liters',
      minimum_level: 50 + (i * 10)
    });
  }
  const createdMaterials = await Material.bulkCreate(materials);

  console.log('Seeding Employees...');
  const employees = [];
  for(let i=1; i<=50; i++) {
    employees.push({
      name: `Employee ${i}`,
      shop_id: shops[i % shops.length].id,
      designation: i % 5 === 0 ? 'Supervisor' : 'Technician'
    });
  }
  const createdEmployees = await Employee.bulkCreate(employees);

  console.log('Generating 90 days history...');
  const today = new Date();
  const productionEntries = [];
  const machineLogs = [];
  const materialStocks = [];
  const workforceLogs = [];
  const delays = [];
  const employeeAttendance = [];
  
  for(let d=90; d>=0; d--) {
    const date = new Date(today);
    date.setDate(date.getDate() - d);
    const dateStr = date.toISOString().split('T')[0];

    // Production
    shops.forEach(shop => {
      products.forEach(product => {
        if(Math.random() > 0.5) {
          const target = Math.floor(Math.random() * 5) + 1;
          const achieved = Math.floor(Math.random() * target) + 1;
          const rejected = Math.random() > 0.8 ? 1 : 0;
          productionEntries.push({
            date: dateStr,
            shop_id: shop.id,
            product_id: product.id,
            target_qty: target,
            achieved_qty: achieved,
            rejected_qty: rejected,
            entered_by: users[0].id
          });
        }
      });
      
      // Workforce
      ['Morning', 'Evening', 'Night'].forEach(shift => {
        workforceLogs.push({
          date: dateStr,
          shop_id: shop.id,
          shift: shift,
          total_count: 20,
          present: 15 + Math.floor(Math.random() * 5),
          absent: Math.floor(Math.random() * 3),
          on_leave: Math.floor(Math.random() * 2),
          overtime_hours: Math.random() > 0.7 ? Math.floor(Math.random() * 10) : 0
        });
      });
      
      // Delays
      if(Math.random() > 0.8) {
        delays.push({
          date: dateStr,
          shop_id: shop.id,
          delay_type: ['Material Shortage', 'Machine Failure', 'Manpower', 'Power Cut', 'Other'][Math.floor(Math.random()*5)],
          duration_hours: Math.random() * 4,
          notes: 'Routine issue reported'
        });
      }
    });

    // Individual Employee Attendance
    createdEmployees.forEach(emp => {
      const rand = Math.random();
      let status = 'Present';
      let ot = 0;
      if (rand > 0.95) status = 'Absent';
      else if (rand > 0.90) status = 'On Leave';
      else if (rand > 0.85) status = 'Half-Day';
      
      if (status === 'Present' && Math.random() > 0.8) ot = Math.floor(Math.random() * 4) + 1;

      employeeAttendance.push({
        date: dateStr,
        employee_id: emp.id,
        shop_id: emp.shop_id,
        status: status,
        overtime_hours: ot
      });
    });

    // Machine logs
    createdMachines.forEach(machine => {
      const opHrs = 10 + Math.random() * 10;
      const maintHrs = Math.random() > 0.8 ? Math.random() * 4 : 0;
      const breakHrs = Math.random() > 0.9 ? Math.random() * 4 : 0;
      machineLogs.push({
        machine_id: machine.id,
        date: dateStr,
        available_hours: 24,
        operating_hours: opHrs,
        maintenance_hours: maintHrs,
        breakdown_hours: breakHrs,
        root_cause: breakHrs > 0 ? 'Sensor Failure' : null
      });
    });

    // Material Stock
    if (d === 0 || d % 7 === 0) { // every week
      createdMaterials.forEach(material => {
        materialStocks.push({
          material_id: material.id,
          date: dateStr,
          opening_stock: 500,
          consumed: Math.floor(Math.random() * 100),
          current_stock: 400 + Math.floor(Math.random() * 100)
        });
      });
    }
  }

  await ProductionEntry.bulkCreate(productionEntries);
  await MachineLog.bulkCreate(machineLogs);
  await MaterialStock.bulkCreate(materialStocks);
  await WorkforceLog.bulkCreate(workforceLogs);
  await Delay.bulkCreate(delays);
  await EmployeeAttendance.bulkCreate(employeeAttendance);

  console.log('Seeding Complete!');
  return true;
}

if (require.main === module) {
  seed().then(() => {
    process.exit(0);
  }).catch(err => {
    console.error('Seeding failed:', err);
    process.exit(1);
  });
}

module.exports = { seed };
