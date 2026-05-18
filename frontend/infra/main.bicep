param location string = resourceGroup().location
param containerImageTag string
@description('Container registry URL')
param containerRegistry string
@description('Container image repository name')
param containerRepository string

resource appServicePlan 'Microsoft.Web/serverfarms@2022-03-01' = {
  name: 'cnxone-asp'
  location: location
  sku: {
    name: 'P1v2'
    capacity: 1
  }
  kind: 'linux'
  properties: {
    reserved: true
  }
}

resource webApp 'Microsoft.Web/sites@2022-03-01' = {
  name: 'cnxone-webapp'
  location: location
  kind: 'app,linux,container'
  properties: {
    serverFarmId: appServicePlan.id
    siteConfig: {
      linuxFxVersion: 'DOCKER|${containerRegistry}/${containerRepository}:${containerImageTag}'
      alwaysOn: true
    }
    httpsOnly: true
  }
}

resource containerRegistry 'Microsoft.ContainerRegistry/registries@2021-09-01' = {
  name: 'cnxoneacr'
  location: location
  sku: {
    name: 'Basic'
  }
  properties: {
    adminUserEnabled: true
  }
}

resource sqlServer 'Microsoft.Sql/servers@2022-05-01-preview' = {
  name: 'cnxone-sqlserver'
  location: location
  properties: {
    administratorLogin: 'sqladmin'
    administratorLoginPassword: '${sqlPassword}' // Key Vault reference recommended
    version: '12.0'
  }
}

resource sqlDatabase 'Microsoft.Sql/servers/databases@2022-05-01-preview' = {
  name: 'cnxonedb'
  parent: sqlServer
  location: location
  sku: {
    name: 'S0'
    tier: 'Standard'
  }
  properties: {
    collation: 'SQL_Latin1_General_CP1_CI_AS'
    maxSizeBytes: 268435456000
  }
}
