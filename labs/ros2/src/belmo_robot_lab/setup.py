from glob import glob
from setuptools import setup

package_name = 'belmo_robot_lab'
setup(
    name=package_name,
    version='0.1.0',
    packages=[package_name],
    data_files=[
        ('share/ament_index/resource_index/packages', ['resource/' + package_name]),
        ('share/' + package_name, ['package.xml']),
        ('share/' + package_name + '/launch', glob('launch/*.launch.py')),
    ],
    install_requires=['setuptools'],
    zip_safe=True,
    maintainer='Mohammad Belal Zaqaibeh',
    maintainer_email='student@example.com',
    description='ROS 2 practical labs 3 and 4',
    license='Apache-2.0',
    entry_points={'console_scripts': [
        'distance_sensor = belmo_robot_lab.distance_sensor:main',
        'obstacle_detector = belmo_robot_lab.obstacle_detector:main',
        'motion_server = belmo_robot_lab.motion_server:main',
        'motion_client = belmo_robot_lab.motion_client:main',
    ]},
)
